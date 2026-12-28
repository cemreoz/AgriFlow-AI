from sqlalchemy import CheckConstraint, UniqueConstraint

from app.db.session import Base
from app.models import (
    Greenhouse,
    GreenhouseBlock,
    Recommendation,
    SensorMeasurement,
    Tariff,
    User,
)
from app.models.recommendation import RECOMMENDATION_STATUSES


EXPECTED_TABLES = {
    "users",
    "greenhouses",
    "greenhouse_blocks",
    "sensor_measurements",
    "tariffs",
    "recommendations",
}


def test_model_imports() -> None:
    assert User.__tablename__ == "users"
    assert Greenhouse.__tablename__ == "greenhouses"
    assert GreenhouseBlock.__tablename__ == "greenhouse_blocks"
    assert SensorMeasurement.__tablename__ == "sensor_measurements"
    assert Tariff.__tablename__ == "tariffs"
    assert Recommendation.__tablename__ == "recommendations"


def test_model_metadata_contains_expected_tables() -> None:
    assert EXPECTED_TABLES.issubset(set(Base.metadata.tables))


EXPECTED_RECOMMENDATION_STATUSES = (
    "pending",
    "approved",
    "applied",
    "rejected",
    "postponed",
    "expired",
)


def test_user_email_unique_constraint() -> None:
    table = Base.metadata.tables["users"]
    unique_constraints = [
        constraint
        for constraint in table.constraints
        if isinstance(constraint, UniqueConstraint)
    ]
    unique_indexes = [index for index in table.indexes if index.unique]

    assert len(unique_constraints) == 1
    assert unique_constraints[0].name == "uq_users_email"
    assert tuple(unique_constraints[0].columns.keys()) == ("email",)
    assert unique_indexes == []
    assert table.c.email.unique is not True


def test_recommendation_statuses_match_mvp_values() -> None:
    table = Base.metadata.tables["recommendations"]
    status_checks = [
        str(constraint.sqltext)
        for constraint in table.constraints
        if isinstance(constraint, CheckConstraint) and constraint.name == "ck_recommendations_status"
    ]

    assert RECOMMENDATION_STATUSES == EXPECTED_RECOMMENDATION_STATUSES
    assert len(status_checks) == 1
    for status in EXPECTED_RECOMMENDATION_STATUSES:
        assert f"'{status}'" in status_checks[0]
    assert "completed" not in status_checks[0]
    assert status_checks[0].count("'") == len(EXPECTED_RECOMMENDATION_STATUSES) * 2


def test_foreign_key_relationships() -> None:
    greenhouses = Base.metadata.tables["greenhouses"]
    blocks = Base.metadata.tables["greenhouse_blocks"]
    measurements = Base.metadata.tables["sensor_measurements"]
    tariffs = Base.metadata.tables["tariffs"]
    recommendations = Base.metadata.tables["recommendations"]

    greenhouse_targets = {fk.column.table.name for fk in greenhouses.foreign_keys}
    block_targets = {fk.column.table.name for fk in blocks.foreign_keys}
    measurement_targets = {fk.column.table.name for fk in measurements.foreign_keys}
    tariff_targets = {fk.column.table.name for fk in tariffs.foreign_keys}
    recommendation_targets = {fk.column.table.name for fk in recommendations.foreign_keys}

    assert greenhouse_targets == {"users"}
    assert block_targets == {"greenhouses"}
    assert measurement_targets == {"greenhouses", "greenhouse_blocks"}
    assert tariff_targets == {"users", "greenhouses"}
    assert recommendation_targets == {"greenhouses", "greenhouse_blocks"}

    assert measurements.c.block_id.nullable is True
    assert tariffs.c.greenhouse_id.nullable is True
    assert recommendations.c.block_id.nullable is True


def test_money_columns_use_numeric() -> None:
    tariffs = Base.metadata.tables["tariffs"]
    recommendations = Base.metadata.tables["recommendations"]

    assert str(tariffs.c.day_price.type).startswith("NUMERIC")
    assert str(tariffs.c.peak_price.type).startswith("NUMERIC")
    assert str(tariffs.c.night_price.type).startswith("NUMERIC")
    assert str(recommendations.c.estimated_savings.type).startswith("NUMERIC")


def test_sensor_measurements_have_time_series_indexes() -> None:
    table = Base.metadata.tables["sensor_measurements"]
    index_columns = {tuple(index.columns.keys()) for index in table.indexes}

    assert ("greenhouse_id", "recorded_at") in index_columns
    assert ("recorded_at",) in index_columns
