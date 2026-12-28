from unittest.mock import patch

import pytest
from fastapi import HTTPException
from google.genai import errors as genai_errors
from google.genai import types

from app.core.config import Settings, settings
from app.services.assistant import SYSTEM_INSTRUCTIONS, get_assistant_provider, set_assistant_provider
from app.services.llm_types import AssistantProviderError, ChatTurn
from app.services.providers.gemini import (
    GEMINI_DIAGNOSTIC_RETRY_ATTEMPTS,
    GeminiAssistantProvider,
    _build_http_options,
    _extract_response_text,
    _log_gemini_call_failure,
)
from app.services.providers.mock import MockAssistantProvider


class _FakeModels:
    def __init__(self, response: types.GenerateContentResponse | None = None, error: Exception | None = None):
        self.response = response
        self.error = error
        self.last_call: dict | None = None

    def generate_content(self, *, model: str, contents, config=None):
        self.last_call = {"model": model, "contents": contents, "config": config}
        if self.error is not None:
            raise self.error
        assert self.response is not None
        return self.response


class _FakeClient:
    def __init__(self, models: _FakeModels):
        self.models = models


def _text_response(text: str) -> types.GenerateContentResponse:
    return types.GenerateContentResponse(
        candidates=[
            types.Candidate(
                content=types.Content(parts=[types.Part.from_text(text=text)], role="model"),
                finish_reason=types.FinishReason.STOP,
            )
        ]
    )


def test_default_gemini_model_is_gemini_3_8_flash() -> None:
    default_model = Settings.model_fields["GEMINI_MODEL"].default
    assert default_model == "gemini-3.8-flash"


def test_gemini_sends_model_system_and_context() -> None:
    models = _FakeModels(response=_text_response("Sera sıcaklığı hakkında bilgi: ölçüm yok."))
    provider = GeminiAssistantProvider(
        api_key="test-key",
        model="gemini-3.8-flash",
        timeout_seconds=30,
        client=_FakeClient(models),
    )
    context = {"greenhouse": {"name": "Test Sera"}, "sensors": {}}
    provider.generate_reply(
        system_instructions=SYSTEM_INSTRUCTIONS,
        context=context,
        history=[],
        user_message="Durum nedir?",
    )
    assert models.last_call is not None
    assert models.last_call["model"] == "gemini-3.8-flash"
    config = models.last_call["config"]
    assert SYSTEM_INSTRUCTIONS in config.system_instruction
    assert "Test Sera" in config.system_instruction
    contents = models.last_call["contents"]
    assert contents[-1].role == "user"
    assert "Durum nedir?" in contents[-1].parts[0].text


def test_gemini_preserves_multi_turn_order() -> None:
    models = _FakeModels(response=_text_response("İkinci turda da Türkçe yanıt."))
    provider = GeminiAssistantProvider(
        api_key="k",
        model="gemini-3.8-flash",
        timeout_seconds=30,
        client=_FakeClient(models),
    )
    history = [
        ChatTurn(role="user", content="İlk soru"),
        ChatTurn(role="assistant", content="İlk cevap"),
    ]
    provider.generate_reply(
        system_instructions="TR",
        context={"greenhouse": {"name": "A"}},
        history=history,
        user_message="İkinci soru",
    )
    roles = [item.role for item in models.last_call["contents"]]
    assert roles == ["user", "model", "user"]
    assert models.last_call["contents"][0].parts[0].text == "İlk soru"
    assert models.last_call["contents"][1].parts[0].text == "İlk cevap"
    assert models.last_call["contents"][2].parts[0].text == "İkinci soru"


def test_gemini_empty_response_raises() -> None:
    empty = types.GenerateContentResponse(candidates=[])
    with pytest.raises(AssistantProviderError):
        _extract_response_text(empty)


def test_gemini_safety_block_raises() -> None:
    blocked = types.GenerateContentResponse(
        prompt_feedback=types.GenerateContentResponsePromptFeedback(
            block_reason=types.BlockedReason.SAFETY,
        )
    )
    with pytest.raises(AssistantProviderError) as exc:
        _extract_response_text(blocked)
    assert "Güvenlik" in exc.value.public_message


def test_http_options_use_single_retry_attempt() -> None:
    opts = _build_http_options(60_000)
    assert opts.retry_options is not None
    assert opts.retry_options.attempts == GEMINI_DIAGNOSTIC_RETRY_ATTEMPTS
    assert opts.timeout == 60_000


def test_client_created_with_diagnostic_retry(caplog: pytest.LogCaptureFixture) -> None:
    with patch("app.services.providers.gemini.genai.Client") as mock_client:
        GeminiAssistantProvider(api_key="unit-test-key", model="gemini-3.8-flash", timeout_seconds=60)
    http_options = mock_client.call_args.kwargs["http_options"]
    assert http_options.retry_options.attempts == 1
    assert "unit-test-key" not in caplog.text
    assert mock_client.call_args.kwargs["api_key"] == "unit-test-key"


def test_gemini_timeout_mapped() -> None:
    models = _FakeModels(error=TimeoutError("timed out"))
    provider = GeminiAssistantProvider(
        api_key="k",
        model="gemini-3.8-flash",
        timeout_seconds=5,
        client=_FakeClient(models),
    )
    with pytest.raises(AssistantProviderError) as exc:
        provider.generate_reply(
            system_instructions="x",
            context={},
            history=[],
            user_message="y",
        )
    assert "zaman aşımı" in exc.value.public_message.lower()


def test_httpx_timeout_exception_mapped() -> None:
    import httpx2

    models = _FakeModels(error=httpx2.TimeoutException("read timed out"))
    provider = GeminiAssistantProvider(
        api_key="k",
        model="gemini-3.8-flash",
        timeout_seconds=5,
        client=_FakeClient(models),
    )
    with pytest.raises(AssistantProviderError) as exc:
        provider.generate_reply(
            system_instructions="x",
            context={},
            history=[],
            user_message="y",
        )
    assert "zaman aşımı" in exc.value.public_message.lower()


def test_server_error_keeps_turkish_5xx_message() -> None:
    models = _FakeModels(
        error=genai_errors.ServerError(503, {"error": {"message": "upstream", "status": "UNAVAILABLE"}})
    )
    provider = GeminiAssistantProvider(
        api_key="k",
        model="gemini-3.8-flash",
        timeout_seconds=5,
        client=_FakeClient(models),
    )
    with pytest.raises(AssistantProviderError) as exc:
        provider.generate_reply(
            system_instructions="x",
            context={},
            history=[],
            user_message="y",
        )
    assert "geçici olarak kullanılamıyor" in exc.value.public_message.lower()
    assert exc.value.status_code == 503


def test_safe_log_excludes_secrets(caplog: pytest.LogCaptureFixture) -> None:
    secret = "AIzaSySHOULD_NOT_APPEAR_IN_LOGS"
    exc = genai_errors.APIError(
        403,
        {"error": {"message": f"bad key {secret}", "status": "PERMISSION_DENIED"}},
    )
    with caplog.at_level("WARNING"):
        _log_gemini_call_failure(exc, elapsed_seconds=1.25, http_status=403)
    assert secret not in caplog.text
    assert "exc_type=APIError" in caplog.text
    assert "http_status=403" in caplog.text
    assert "elapsed_seconds=1.250" in caplog.text


def test_client_error_403_maps_to_auth_message() -> None:
    models = _FakeModels(
        error=genai_errors.ClientError(403, {"error": {"message": "denied", "status": "PERMISSION_DENIED"}})
    )
    provider = GeminiAssistantProvider(
        api_key="k",
        model="gemini-3.8-flash",
        timeout_seconds=5,
        client=_FakeClient(models),
    )
    with pytest.raises(AssistantProviderError) as exc:
        provider.generate_reply(
            system_instructions="x",
            context={},
            history=[],
            user_message="y",
        )
    assert "reddetti" in exc.value.public_message.lower()


def test_gemini_rate_limit_maps_to_429() -> None:
    models = _FakeModels(
        error=genai_errors.ClientError(429, {"error": {"message": "quota", "status": "RESOURCE_EXHAUSTED"}})
    )
    provider = GeminiAssistantProvider(
        api_key="k",
        model="gemini-3.8-flash",
        timeout_seconds=5,
        client=_FakeClient(models),
    )
    with pytest.raises(AssistantProviderError) as exc:
        provider.generate_reply(
            system_instructions="x",
            context={},
            history=[],
            user_message="y",
        )
    assert exc.value.status_code == 429


def test_get_provider_gemini_without_key_503() -> None:
    set_assistant_provider(None)
    with patch.object(settings, "ASSISTANT_PROVIDER", "gemini"), patch.object(settings, "GEMINI_API_KEY", ""):
        with pytest.raises(HTTPException) as exc:
            get_assistant_provider()
        assert exc.value.status_code == 503
        assert "GEMINI" not in str(exc.value.detail)
        assert "AIza" not in str(exc.value.detail)


def test_get_provider_unknown_is_safe() -> None:
    set_assistant_provider(None)
    with patch.object(settings, "ASSISTANT_PROVIDER", "unknown-provider"):
        with pytest.raises(HTTPException) as exc:
            get_assistant_provider()
        assert exc.value.status_code == 503
        assert "Geçersiz" in exc.value.detail


def test_mock_provider_still_used() -> None:
    set_assistant_provider(None)
    with patch.object(settings, "ASSISTANT_PROVIDER", "mock"):
        provider = get_assistant_provider()
    assert isinstance(provider, MockAssistantProvider)


def test_gemini_api_error_does_not_leak_secrets() -> None:
    secret = "AIzaSyFAKE_SECRET_KEY_FOR_TEST"
    models = _FakeModels(
        error=genai_errors.APIError(
            403,
            {"error": {"message": f"Invalid key {secret}", "status": "PERMISSION_DENIED"}},
        )
    )
    provider = GeminiAssistantProvider(
        api_key="k",
        model="gemini-3.8-flash",
        timeout_seconds=5,
        client=_FakeClient(models),
    )
    with pytest.raises(AssistantProviderError) as exc:
        provider.generate_reply(
            system_instructions="x",
            context={},
            history=[],
            user_message="y",
        )
    assert secret not in exc.value.public_message
    assert "AIza" not in exc.value.public_message