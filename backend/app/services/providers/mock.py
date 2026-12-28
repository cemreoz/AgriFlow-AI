from __future__ import annotations

from app.services.llm_types import AssistantLLMProvider, ChatTurn

MOCK_PROVIDER_LABEL = "[Geliştirme mock sağlayıcısı]"


class MockAssistantProvider(AssistantLLMProvider):
    def generate_reply(
        self,
        *,
        system_instructions: str,
        context: dict,
        history: list[ChatTurn],
        user_message: str,
    ) -> str:
        greenhouse_name = context.get("greenhouse", {}).get("name", "Sera")
        fresh_types = [
            name
            for name, payload in (context.get("sensors") or {}).items()
            if (payload or {}).get("latest") and (payload["latest"] or {}).get("fresh")
        ]
        stale_types = [
            name
            for name, payload in (context.get("sensors") or {}).items()
            if (payload or {}).get("latest") and not (payload["latest"] or {}).get("fresh")
        ]
        missing_types = [
            name
            for name, payload in (context.get("sensors") or {}).items()
            if (payload or {}).get("latest") is None
        ]
        open_recs = context.get("open_recommendations") or []
        lines = [
            MOCK_PROVIDER_LABEL,
            "Bu yanıt gerçek bir yapay zeka modeli değildir; yalnızca geliştirme ve test içindir.",
            f"{greenhouse_name} için sorunuz: «{user_message.strip()}»",
        ]
        if fresh_types:
            lines.append(f"Taze ölçümü olan sensörler: {', '.join(fresh_types)}.")
        if stale_types:
            lines.append(
                f"Taze olmayan (yalnızca geçmiş) ölçümü olan sensörler: {', '.join(stale_types)}."
            )
        if missing_types:
            lines.append(f"Ölçüm bulunmayan sensörler: {', '.join(missing_types)}.")
        if open_recs:
            lines.append(f"Açık öneri sayısı: {len(open_recs)}.")
        else:
            lines.append("Açık kural tabanlı öneri yok.")
        if len(history) > 0:
            prior = history[-1].content[:120]
            lines.append(f"Önceki turdan son mesaj: «{prior}»…")
        lines.append("ASSISTANT_PROVIDER=gemini ile Google Gemini Flash kullanılabilir.")
        return "\n".join(lines)