from __future__ import annotations

import asyncio
import json
import logging
import time
from typing import TYPE_CHECKING, Any, Protocol

from google import genai
from google.genai import errors as genai_errors
from google.genai import types

from app.services.llm_types import AssistantProviderError, ChatTurn

if TYPE_CHECKING:
    from google.genai.client import Client

logger = logging.getLogger(__name__)

ASSISTANT_MAX_RESPONSE_CHARS = 12_000
GEMINI_MAX_OUTPUT_TOKENS = 2048
# google-genai types.HttpRetryOptions: attempts 0 or 1 = no retries (SDK 3.12.0).
GEMINI_DIAGNOSTIC_RETRY_ATTEMPTS = 1


class _ModelsFacade(Protocol):
    def generate_content(
        self,
        *,
        model: str,
        contents: types.ContentListUnionDict,
        config: types.GenerateContentConfigOrDict | None = None,
    ) -> types.GenerateContentResponse: ...


def _timeout_exception_types() -> tuple[type[BaseException], ...]:
    exc_types: list[type[BaseException]] = [TimeoutError, asyncio.TimeoutError]
    try:
        import httpx

        exc_types.append(httpx.TimeoutException)
    except ImportError:
        pass
    try:
        import httpx2

        exc_types.append(httpx2.TimeoutException)
    except ImportError:
        pass
    return tuple(exc_types)


def _connect_exception_types() -> tuple[type[BaseException], ...]:
    exc_types: list[type[BaseException]] = [OSError, ConnectionError]
    try:
        import httpx

        exc_types.append(httpx.ConnectError)
    except ImportError:
        pass
    try:
        import httpx2

        exc_types.append(httpx2.ConnectError)
    except ImportError:
        pass
    return tuple(exc_types)


_TIMEOUT_EXC = _timeout_exception_types()
_CONNECT_EXC = _connect_exception_types()


def _http_status_from_exception(exc: BaseException) -> int | None:
    code = getattr(exc, "code", None)
    if isinstance(code, int):
        return code
    return None


def _safe_request_id(exc: BaseException) -> str | None:
    response = getattr(exc, "response", None)
    if response is None:
        return None
    headers = getattr(response, "headers", None)
    if headers is None:
        return None
    for key in (
        "x-request-id",
        "X-Request-Id",
        "x-goog-request-id",
        "X-Goog-Request-Id",
    ):
        value = headers.get(key) if hasattr(headers, "get") else None
        if value:
            return str(value)[:128]
    return None


def _log_gemini_call_failure(
    exc: BaseException,
    *,
    elapsed_seconds: float,
    http_status: int | None = None,
) -> None:
    status = http_status if http_status is not None else _http_status_from_exception(exc)
    request_id = _safe_request_id(exc)
    logger.warning(
        "Gemini assistant call failed exc_type=%s http_status=%s elapsed_seconds=%.3f request_id=%s",
        type(exc).__name__,
        status if status is not None else "-",
        elapsed_seconds,
        request_id or "-",
    )


def _build_http_options(timeout_ms: int) -> types.HttpOptions:
    return types.HttpOptions(
        timeout=timeout_ms,
        retry_options=types.HttpRetryOptions(attempts=GEMINI_DIAGNOSTIC_RETRY_ATTEMPTS),
    )


class GeminiAssistantProvider:
    """Google Gemini Flash provider using the official google-genai SDK."""

    def __init__(
        self,
        *,
        api_key: str,
        model: str,
        timeout_seconds: int,
        client: Client | None = None,
    ) -> None:
        self._model = model.strip()
        self._timeout_ms = max(1, timeout_seconds) * 1000
        self._client = client or self._create_client(api_key)

    def _create_client(self, api_key: str) -> Client:
        try:
            return genai.Client(
                api_key=api_key,
                http_options=_build_http_options(self._timeout_ms),
            )
        except Exception as exc:
            _log_gemini_call_failure(exc, elapsed_seconds=0.0)
            raise AssistantProviderError(
                "AI sağlayıcısı başlatılamadı. Lütfen daha sonra tekrar deneyin.",
            ) from exc

    @property
    def models(self) -> _ModelsFacade:
        return self._client.models

    def generate_reply(
        self,
        *,
        system_instructions: str,
        context: dict[str, Any],
        history: list[ChatTurn],
        user_message: str,
    ) -> str:
        context_json = json.dumps(context, ensure_ascii=False)
        system_text = (
            f"{system_instructions}\n\n"
            "## Sera bağlamı (yalnızca bu JSON'daki verileri kullan)\n"
            f"{context_json}"
        )
        contents = self._build_contents(history, user_message)
        config = types.GenerateContentConfig(
            system_instruction=system_text,
            max_output_tokens=GEMINI_MAX_OUTPUT_TOKENS,
            temperature=0.4,
        )
        started = time.perf_counter()
        try:
            response = self.models.generate_content(
                model=self._model,
                contents=contents,
                config=config,
            )
        except genai_errors.ClientError as exc:
            elapsed = time.perf_counter() - started
            _log_gemini_call_failure(exc, elapsed_seconds=elapsed)
            raise _map_client_error(exc) from exc
        except genai_errors.ServerError as exc:
            elapsed = time.perf_counter() - started
            _log_gemini_call_failure(exc, elapsed_seconds=elapsed)
            raise AssistantProviderError(
                "AI servisi geçici olarak kullanılamıyor. Lütfen daha sonra tekrar deneyin.",
            ) from exc
        except genai_errors.APIError as exc:
            elapsed = time.perf_counter() - started
            _log_gemini_call_failure(exc, elapsed_seconds=elapsed)
            raise _map_api_error(exc) from exc
        except _TIMEOUT_EXC as exc:
            elapsed = time.perf_counter() - started
            _log_gemini_call_failure(exc, elapsed_seconds=elapsed)
            raise AssistantProviderError(
                "AI yanıtı zaman aşımına uğradı. Mesajınız kaydedildi; lütfen tekrar deneyin.",
            ) from exc
        except _CONNECT_EXC as exc:
            elapsed = time.perf_counter() - started
            _log_gemini_call_failure(exc, elapsed_seconds=elapsed)
            raise AssistantProviderError(
                "AI servisine bağlanılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.",
            ) from exc
        except Exception as exc:
            elapsed = time.perf_counter() - started
            _log_gemini_call_failure(exc, elapsed_seconds=elapsed)
            raise AssistantProviderError(
                "AI sağlayıcısı şu anda yanıt üretemiyor. Mesajınız kaydedildi.",
            ) from exc

        elapsed = time.perf_counter() - started
        logger.info(
            "Gemini assistant call succeeded elapsed_seconds=%.3f", elapsed
        )
        return _extract_response_text(response)

    @staticmethod
    def _build_contents(history: list[ChatTurn], user_message: str) -> list[types.Content]:
        contents: list[types.Content] = []
        for turn in history:
            role = "user" if turn.role == "user" else "model"
            contents.append(
                types.Content(role=role, parts=[types.Part.from_text(text=turn.content)])
            )
        contents.append(
            types.Content(
                role="user",
                parts=[types.Part.from_text(text=user_message.strip())],
            )
        )
        return contents


def _extract_response_text(response: types.GenerateContentResponse) -> str:
    feedback = response.prompt_feedback
    if feedback is not None and feedback.block_reason is not None:
        raise AssistantProviderError(
            "Güvenlik filtresi nedeniyle yanıt üretilemedi. Sorunuzu farklı şekilde ifade etmeyi deneyin.",
        )

    if response.candidates:
        for candidate in response.candidates:
            if candidate.finish_reason and str(candidate.finish_reason).upper() in {
                "SAFETY",
                "IMAGE_SAFETY",
                "BLOCKLIST",
                "PROHIBITED_CONTENT",
            }:
                raise AssistantProviderError(
                    "Güvenlik filtresi nedeniyle yanıt üretilemedi. Sorunuzu farklı şekilde ifade etmeyi deneyin.",
                )

    text = (response.text or "").strip()
    if not text:
        raise AssistantProviderError(
            "AI sağlayıcısı geçerli bir yanıt döndürmedi. Lütfen tekrar deneyin.",
        )
    if len(text) > ASSISTANT_MAX_RESPONSE_CHARS:
        text = text[:ASSISTANT_MAX_RESPONSE_CHARS].rstrip() + "…"
    return text


def _map_client_error(exc: genai_errors.ClientError) -> AssistantProviderError:
    code = getattr(exc, "code", None)
    if code == 429:
        return AssistantProviderError(
            "AI servis kotası aşıldı. Lütfen bir süre sonra tekrar deneyin.",
            status_code=429,
        )
    if code in (401, 403):
        return AssistantProviderError(
            "AI sağlayıcısı isteği reddetti. Lütfen daha sonra tekrar deneyin.",
        )
    if code == 400:
        return AssistantProviderError(
            "İstek işlenemedi. Lütfen mesajınızı kısaltıp tekrar deneyin.",
        )
    return AssistantProviderError(
        "AI sağlayıcısı isteği reddetti. Lütfen daha sonra tekrar deneyin.",
    )


def _map_api_error(exc: genai_errors.APIError) -> AssistantProviderError:
    code = getattr(exc, "code", 0) or 0
    if code == 429:
        return AssistantProviderError(
            "AI servis kotası aşıldı. Lütfen bir süre sonra tekrar deneyin.",
            status_code=429,
        )
    if code == 408:
        return AssistantProviderError(
            "AI yanıtı zaman aşımına uğradı. Mesajınız kaydedildi; lütfen tekrar deneyin.",
        )
    if code in {500, 502, 503, 504}:
        return AssistantProviderError(
            "AI servisi geçici olarak kullanılamıyor. Lütfen daha sonra tekrar deneyin.",
        )
    return AssistantProviderError(
        "AI sağlayıcısı şu anda yanıt üretemiyor. Mesajınız kaydedildi.",
    )