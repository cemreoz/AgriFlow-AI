from datetime import UTC, datetime, timedelta
from uuid import uuid4

import jwt
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import create_access_token
from app.models.user import User

REGISTER_PAYLOAD = {
    "full_name": "Ayse Yilmaz",
    "email": "  Ayse.Yilmaz@Example.COM ",
    "password": "StrongPass123",
}


def _assert_no_password_hash(payload: object) -> None:
    serialized = str(payload).lower()
    assert "hashed_password" not in serialized
    assert "strongpass123" not in serialized


def test_register_success(client: TestClient) -> None:
    response = client.post("/api/v1/auth/register", json=REGISTER_PAYLOAD)

    assert response.status_code == 201
    payload = response.json()
    assert payload["token_type"] == "bearer"
    assert payload["access_token"]
    assert payload["user"]["email"] == "ayse.yilmaz@example.com"
    assert payload["user"]["full_name"] == "Ayse Yilmaz"
    assert payload["user"]["is_active"] is True
    _assert_no_password_hash(payload)


def test_register_normalizes_email(client: TestClient, db_session: Session) -> None:
    response = client.post("/api/v1/auth/register", json=REGISTER_PAYLOAD)

    assert response.status_code == 201
    assert response.json()["user"]["email"] == "ayse.yilmaz@example.com"

    user = db_session.scalar(select(User).where(User.email == "ayse.yilmaz@example.com"))
    assert user is not None
    assert user.email == "ayse.yilmaz@example.com"


def test_register_stores_argon2_hash(client: TestClient, db_session: Session) -> None:
    response = client.post("/api/v1/auth/register", json=REGISTER_PAYLOAD)

    assert response.status_code == 201
    user = db_session.scalar(select(User).where(User.email == "ayse.yilmaz@example.com"))
    assert user is not None
    assert user.hashed_password != REGISTER_PAYLOAD["password"]
    assert user.hashed_password.startswith("$argon2")
    assert REGISTER_PAYLOAD["password"] not in user.hashed_password


def test_register_duplicate_email(client: TestClient) -> None:
    first = client.post("/api/v1/auth/register", json=REGISTER_PAYLOAD)
    second = client.post(
        "/api/v1/auth/register",
        json={**REGISTER_PAYLOAD, "email": "ayse.yilmaz@example.com"},
    )

    assert first.status_code == 201
    assert second.status_code == 409


def test_login_success(client: TestClient) -> None:
    register = client.post("/api/v1/auth/register", json=REGISTER_PAYLOAD)
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "AYSE.YILMAZ@EXAMPLE.COM", "password": "StrongPass123"},
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["access_token"]
    assert payload["user"]["email"] == "ayse.yilmaz@example.com"
    _assert_no_password_hash(payload)

    token_payload = jwt.decode(
        payload["access_token"],
        settings.JWT_SECRET_KEY,
        algorithms=[settings.JWT_ALGORITHM],
    )
    assert token_payload["sub"] == register.json()["user"]["id"]
    assert "exp" in token_payload


def test_login_wrong_password(client: TestClient) -> None:
    client.post("/api/v1/auth/register", json=REGISTER_PAYLOAD)
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "ayse.yilmaz@example.com", "password": "WrongPass123"},
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password"


def test_login_unknown_email(client: TestClient) -> None:
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "missing@example.com", "password": "StrongPass123"},
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password"


def test_profile_rejects_invalid_jwt(client: TestClient) -> None:
    response = client.get(
        "/api/v1/users/me",
        headers={"Authorization": "Bearer invalid.token.value"},
    )

    assert response.status_code == 401


def test_profile_rejects_expired_jwt(client: TestClient) -> None:
    register = client.post("/api/v1/auth/register", json=REGISTER_PAYLOAD)
    user_id = register.json()["user"]["id"]
    expired = jwt.encode(
        {
            "sub": user_id,
            "iat": datetime.now(UTC) - timedelta(minutes=10),
            "exp": datetime.now(UTC) - timedelta(minutes=1),
        },
        settings.JWT_SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM,
    )

    response = client.get(
        "/api/v1/users/me",
        headers={"Authorization": f"Bearer {expired}"},
    )

    assert response.status_code == 401


def test_profile_requires_token(client: TestClient) -> None:
    response = client.get("/api/v1/users/me")
    assert response.status_code == 401


def test_profile_with_valid_token(client: TestClient) -> None:
    register = client.post("/api/v1/auth/register", json=REGISTER_PAYLOAD)
    token = register.json()["access_token"]

    response = client.get(
        "/api/v1/users/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["email"] == "ayse.yilmaz@example.com"
    assert payload["full_name"] == "Ayse Yilmaz"
    assert payload["is_active"] is True
    assert "id" in payload
    assert "created_at" in payload
    _assert_no_password_hash(payload)


def test_inactive_user_cannot_login(client: TestClient, db_session: Session) -> None:
    register = client.post("/api/v1/auth/register", json=REGISTER_PAYLOAD)
    token = register.json()["access_token"]
    user = db_session.scalar(select(User).where(User.email == "ayse.yilmaz@example.com"))
    assert user is not None
    user.is_active = False
    db_session.commit()

    login_response = client.post(
        "/api/v1/auth/login",
        json={"email": "ayse.yilmaz@example.com", "password": "StrongPass123"},
    )
    profile_response = client.get(
        "/api/v1/users/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert login_response.status_code == 401
    assert login_response.json()["detail"] == "Invalid email or password"
    assert profile_response.status_code == 401


def test_responses_do_not_include_hashed_password(client: TestClient) -> None:
    register = client.post("/api/v1/auth/register", json=REGISTER_PAYLOAD)
    login = client.post(
        "/api/v1/auth/login",
        json={"email": "ayse.yilmaz@example.com", "password": "StrongPass123"},
    )
    profile = client.get(
        "/api/v1/users/me",
        headers={"Authorization": f"Bearer {register.json()['access_token']}"},
    )

    for response in (register, login, profile):
        _assert_no_password_hash(response.json())
        if "user" in response.json():
            assert "hashed_password" not in response.json()["user"]
        else:
            assert "hashed_password" not in response.json()


def test_profile_rejects_token_for_missing_user(client: TestClient) -> None:
    token = create_access_token(uuid4())
    response = client.get(
        "/api/v1/users/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 401
