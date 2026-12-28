from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Any


class AssistantProviderError(Exception):
    """LLM sağlayıcısı yanıt üretemedi (kullanıcıya güvenli mesaj)."""

    def __init__(self, public_message: str, *, status_code: int = 503) -> None:
        self.public_message = public_message
        self.status_code = status_code
        super().__init__(public_message)


@dataclass(frozen=True)
class ChatTurn:
    role: str
    content: str


class AssistantLLMProvider(ABC):
    @abstractmethod
    def generate_reply(
        self,
        *,
        system_instructions: str,
        context: dict[str, Any],
        history: list[ChatTurn],
        user_message: str,
    ) -> str:
        raise NotImplementedError