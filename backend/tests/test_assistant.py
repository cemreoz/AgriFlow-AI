from datetime import UTC, datetime, timedelta
from uuid import UUID

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.assistant import MESSAGE_CONTENT_MAX_LENGTH
from app.services.assistant import set_assistant_provider
from app.services.llm_types import AssistantLLMProvider, AssistantProviderError
from app.services.providers.mock import MOCK_PROVIDER_LABEL
from app.services.assistant_context import build_greenhouse_assistant_context

GREENHOUSE_PAYLOAD = {
    "name": "Assistant Sera",
    "location": "Antalya",
    "area": "500.00",
    "crop_type": "Domates",
    "growth_stage": "Vegetatif",
    "status": "normal",
}


def _auth(client: TestClient, email: str) -> dict[str, str]:
    response = client.post(
        "/api/v1/auth/register",
        json={"full_name": "Assistant User", "email": email, "password": "StrongPass123"},
    )
    assert response.status_code == 201
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def _greenhouse(client: TestClient, headers: dict[str, str]) -> dict:
    response = client.post("/api/v1/greenhouses", json=GREENHOUSE_PAYLOAD, headers=headers)
    assert response.status_code == 201
    return response.json()


def _conversation(client: TestClient, headers: dict[str, str], greenhouse_id: str, title: str = "Test") -> dict:
    response = client.post(
        f"/api/v1/greenhouses/{greenhouse_id}/assistant/conversations",
        json={"title": title},
        headers=headers,
    )
    assert response.status_code == 201
    return response.json()


def _measurement(
    client: TestClient,
    headers: dict[str, str],
    greenhouse_id: str,
    *,
    recorded_at: str,
    sensor_type: str = "temperature",
    value: str = "22.5000",
    unit: str = "C",
) -> None:
    response = client.post(
        f"/api/v1/greenhouses/{greenhouse_id}/measurements",
        json={
            "sensor_type": sensor_type,
            "value": value,
            "unit": unit,
            "recorded_at": recorded_at,
        },
        headers=headers,
    )
    assert response.status_code == 201


class FailingProvider(AssistantLLMProvider):
    def generate_reply(self, **kwargs: object) -> str:
        raise AssistantProviderError("mock failure")


def test_create_list_send_and_history(client: TestClient) -> None:
    headers = _auth(client, "assistant.flow.a@example.com")
    gh = _greenhouse(client, headers)
    conv = _conversation(client, headers, gh["id"], "Sohbet 1")

    listed = client.get(f"/api/v1/greenhouses/{gh['id']}/assistant/conversations", headers=headers)
    assert listed.status_code == 200
    assert len(listed.json()) == 1
    assert listed.json()[0]["id"] == conv["id"]

    sent = client.post(
        f"/api/v1/assistant/conversations/{conv['id']}/messages",
        json={"content": "Sera durumu nedir?"},
        headers=headers,
    )
    assert sent.status_code == 200
    body = sent.json()
    assert body["user_message"]["role"] == "user"
    assert body["assistant_message"]["role"] == "assistant"
    assert MOCK_PROVIDER_LABEL in body["assistant_message"]["content"]

    history = client.get(f"/api/v1/assistant/conversations/{conv['id']}/messages", headers=headers)
    assert history.status_code == 200
    assert len(history.json()) == 2


def test_foreign_greenhouse_create_conversation_404(client: TestClient) -> None:
    headers_a = _auth(client, "assistant.foreign.a@example.com")
    headers_b = _auth(client, "assistant.foreign.b@example.com")
    gh_b = _greenhouse(client, headers_b)
    response = client.post(
        f"/api/v1/greenhouses/{gh_b['id']}/assistant/conversations",
        json={},
        headers=headers_a,
    )
    assert response.status_code == 404


def test_foreign_conversation_messages_404(client: TestClient) -> None:
    headers_a = _auth(client, "assistant.conv.a@example.com")
    headers_b = _auth(client, "assistant.conv.b@example.com")
    gh_a = _greenhouse(client, headers_a)
    conv = _conversation(client, headers_a, gh_a["id"])

    read = client.get(f"/api/v1/assistant/conversations/{conv['id']}/messages", headers=headers_b)
    assert read.status_code == 404

    send = client.post(
        f"/api/v1/assistant/conversations/{conv['id']}/messages",
        json={"content": "Merhaba"},
        headers=headers_b,
    )
    assert send.status_code == 404


def test_context_without_measurements_null_and_counts(
    client: TestClient, db_session: Session
) -> None:
    headers = _auth(client, "assistant.emptyctx@example.com")
    gh = _greenhouse(client, headers)
    from app.models.user import User

    user = db_session.scalar(select(User).where(User.email == "assistant.emptyctx@example.com"))
    assert user is not None
    context = build_greenhouse_assistant_context(db_session, user, UUID(gh["id"]))
    assert context["sensors"]["temperature"]["latest"] is None
    assert context["sensors"]["humidity"]["latest"] is None
    assert context["sensors"]["temperature"]["count_last_24h"] == 0


def test_stale_measurement_not_fresh(client: TestClient, db_session: Session) -> None:
    headers = _auth(client, "assistant.stale@example.com")
    gh = _greenhouse(client, headers)
    old = (datetime.now(UTC) - timedelta(hours=48)).isoformat()
    _measurement(
        client,
        headers,
        gh["id"],
        recorded_at=old,
        sensor_type="humidity",
        value="60.0000",
        unit="%",
    )

    from app.models.user import User

    user = db_session.scalar(select(User).where(User.email == "assistant.stale@example.com"))
    assert user is not None
    context = build_greenhouse_assistant_context(db_session, user, UUID(gh["id"]))
    latest = context["sensors"]["humidity"]["latest"]
    assert latest is not None
    assert latest["fresh"] is False


def test_fresh_measurement_flag(client: TestClient, db_session: Session) -> None:
    headers = _auth(client, "assistant.fresh@example.com")
    gh = _greenhouse(client, headers)
    recent = (datetime.now(UTC) - timedelta(hours=1)).isoformat()
    _measurement(client, headers, gh["id"], recorded_at=recent)

    from app.models.user import User

    user = db_session.scalar(select(User).where(User.email == "assistant.fresh@example.com"))
    assert user is not None
    context = build_greenhouse_assistant_context(db_session, user, UUID(gh["id"]))
    latest = context["sensors"]["temperature"]["latest"]
    assert latest is not None
    assert latest["fresh"] is True


def test_provider_failure_keeps_user_message(client: TestClient) -> None:
    set_assistant_provider(FailingProvider())
    headers = _auth(client, "assistant.fail@example.com")
    gh = _greenhouse(client, headers)
    conv = _conversation(client, headers, gh["id"])

    response = client.post(
        f"/api/v1/assistant/conversations/{conv['id']}/messages",
        json={"content": "Bu mesaj kaydedilmeli"},
        headers=headers,
    )
    assert response.status_code == 503
    assert "kaydedildi" in response.json()["detail"].lower()

    history = client.get(f"/api/v1/assistant/conversations/{conv['id']}/messages", headers=headers)
    assert history.status_code == 200
    assert len(history.json()) == 1
    assert history.json()[0]["role"] == "user"


def test_empty_message_rejected(client: TestClient) -> None:
    headers = _auth(client, "assistant.emptymsg@example.com")
    gh = _greenhouse(client, headers)
    conv = _conversation(client, headers, gh["id"])
    response = client.post(
        f"/api/v1/assistant/conversations/{conv['id']}/messages",
        json={"content": "   "},
        headers=headers,
    )
    assert response.status_code == 422


def test_message_length_limit(client: TestClient) -> None:
    headers = _auth(client, "assistant.longmsg@example.com")
    gh = _greenhouse(client, headers)
    conv = _conversation(client, headers, gh["id"])
    response = client.post(
        f"/api/v1/assistant/conversations/{conv['id']}/messages",
        json={"content": "x" * (MESSAGE_CONTENT_MAX_LENGTH + 1)},
        headers=headers,
    )
    assert response.status_code == 422


def test_jwt_required(client: TestClient) -> None:
    response = client.get("/api/v1/assistant/conversations/00000000-0000-0000-0000-000000000001/messages")
    assert response.status_code == 401


def test_mock_multi_turn_conversation(client: TestClient) -> None:
    headers = _auth(client, "assistant.multiturn@example.com")
    gh = _greenhouse(client, headers)
    conv = _conversation(client, headers, gh["id"])

    first = client.post(
        f"/api/v1/assistant/conversations/{conv['id']}/messages",
        json={"content": "İlk mesaj"},
        headers=headers,
    )
    assert first.status_code == 200

    second = client.post(
        f"/api/v1/assistant/conversations/{conv['id']}/messages",
        json={"content": "İkinci mesaj"},
        headers=headers,
    )
    assert second.status_code == 200
    assert "Önceki turdan" in second.json()["assistant_message"]["content"]

    history = client.get(f"/api/v1/assistant/conversations/{conv['id']}/messages", headers=headers)
    assert len(history.json()) == 4


def test_rate_limit(client: TestClient, monkeypatch: pytest.MonkeyPatch) -> None:
    import app.services.assistant as assistant_module

    monkeypatch.setattr(assistant_module._rate_limiter, "_max", 2)
    assistant_module._rate_limiter._events.clear()

    headers = _auth(client, "assistant.ratelimit@example.com")
    gh = _greenhouse(client, headers)
    conv = _conversation(client, headers, gh["id"])

    for _ in range(2):
        ok = client.post(
            f"/api/v1/assistant/conversations/{conv['id']}/messages",
            json={"content": "ping"},
            headers=headers,
        )
        assert ok.status_code == 200

    blocked = client.post(
        f"/api/v1/assistant/conversations/{conv['id']}/messages",
        json={"content": "overflow"},
        headers=headers,
    )
    assert blocked.status_code == 429
    assert "fazla istek" in blocked.json()["detail"].lower()


def test_list_conversations_scoped_to_greenhouse(client: TestClient) -> None:
    headers = _auth(client, "assistant.scope@example.com")
    gh1 = _greenhouse(client, headers)
    payload2 = {**GREENHOUSE_PAYLOAD, "name": "İkinci sera"}
    gh2 = client.post("/api/v1/greenhouses", json=payload2, headers=headers).json()
    _conversation(client, headers, gh1["id"], "Sera1")
    _conversation(client, headers, gh2["id"], "Sera2")

    list1 = client.get(f"/api/v1/greenhouses/{gh1['id']}/assistant/conversations", headers=headers)
    list2 = client.get(f"/api/v1/greenhouses/{gh2['id']}/assistant/conversations", headers=headers)
    assert len(list1.json()) == 1
    assert len(list2.json()) == 1
    assert list1.json()[0]["title"] == "Sera1"
    assert list2.json()[0]["title"] == "Sera2"