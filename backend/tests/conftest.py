import os
from collections.abc import Generator

os.environ.setdefault("APP_NAME", "AgriFlow AI")
os.environ.setdefault("APP_ENV", "test")
os.environ.setdefault(
    "DATABASE_URL",
    "postgresql+psycopg://agriflow_user@localhost:5432/agriflow_db",
)
os.environ.setdefault(
    "JWT_SECRET_KEY",
    "agriflow-test-jwt-secret-key-32chars",
)
os.environ.setdefault("JWT_ALGORITHM", "HS256")
os.environ.setdefault("ACCESS_TOKEN_EXPIRE_MINUTES", "30")
os.environ["ASSISTANT_PROVIDER"] = "mock"

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.session import get_db
from app.main import app
from app.models.assistant import AIConversation, AIMessage
from app.models.greenhouse import Greenhouse, GreenhouseBlock
from app.models.recommendation import Recommendation
from app.models.sensor import SensorMeasurement
from app.models.tariff import Tariff
from app.models.user import User


@pytest.fixture
def db_session() -> Generator[Session, None, None]:
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    @event.listens_for(engine, "connect")
    def _enable_sqlite_foreign_keys(dbapi_connection, _connection_record) -> None:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    User.__table__.create(engine)
    Greenhouse.__table__.create(engine)
    GreenhouseBlock.__table__.create(engine)
    SensorMeasurement.__table__.create(engine)
    Tariff.__table__.create(engine)
    Recommendation.__table__.create(engine)
    AIConversation.__table__.create(engine)
    AIMessage.__table__.create(engine)
    testing_session = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    session = testing_session()
    try:
        yield session
    finally:
        session.close()
        engine.dispose()


@pytest.fixture
def client(db_session: Session) -> Generator[TestClient, None, None]:
    def override_get_db() -> Generator[Session, None, None]:
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture(autouse=True)
def _reset_assistant_provider() -> Generator[None, None, None]:
    from app.services.assistant import set_assistant_provider

    set_assistant_provider(None)
    yield
    set_assistant_provider(None)
