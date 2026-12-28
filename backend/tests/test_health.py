import os
from unittest.mock import patch

os.environ.setdefault("APP_NAME", "AgriFlow AI")
os.environ.setdefault("APP_ENV", "test")
os.environ.setdefault(
    "DATABASE_URL",
    "postgresql+psycopg://agriflow_user@localhost:5432/agriflow_db",
)

from fastapi.testclient import TestClient
from sqlalchemy.exc import OperationalError

from app.main import app

client = TestClient(app)


def test_health_returns_ok() -> None:
    response = client.get("/health")

    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["app"] == "AgriFlow AI"


def test_health_db_returns_ok_when_database_is_reachable() -> None:
    with patch("app.api.health.ping_database", return_value=None):
        response = client.get("/health/db")

    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["database"] == "connected"


def test_health_db_returns_503_when_database_is_unavailable() -> None:
    with patch(
        "app.api.health.ping_database",
        side_effect=OperationalError("SELECT 1", {}, Exception("connection failed")),
    ):
        response = client.get("/health/db")

    assert response.status_code == 503
    payload = response.json()
    detail = str(payload.get("detail", "")).lower()
    assert "password" not in detail
    assert "postgresql" not in detail
    assert "agriflow_user" not in detail
    assert "database_url" not in detail
