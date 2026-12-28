import ast
from pathlib import Path

from sqlalchemy import CheckConstraint, UniqueConstraint

from app.db.session import Base
from app.models.recommendation import RECOMMENDATION_STATUSES

BACKEND_DIR = Path(__file__).resolve().parents[1]
VERSIONS_DIR = BACKEND_DIR / "migrations" / "versions"
INITIAL_MIGRATION = VERSIONS_DIR / "20261227_0001_initial_schema.py"

EXPECTED_RECOMMENDATION_STATUSES = (
    "pending",
    "approved",
    "applied",
    "rejected",
    "postponed",
    "expired",
)


def test_alembic_configuration_files_exist() -> None:
    assert (BACKEND_DIR / "alembic.ini").is_file()
    assert (BACKEND_DIR / "migrations" / "env.py").is_file()
    assert VERSIONS_DIR.is_dir()
    assert INITIAL_MIGRATION.is_file()


def test_alembic_ini_points_to_migrations() -> None:
    content = (BACKEND_DIR / "alembic.ini").read_text(encoding="utf-8")
    assert "script_location = migrations" in content
    assert "driver://user@localhost/dbname" in content


def test_alembic_env_uses_settings_and_models() -> None:
    content = (BACKEND_DIR / "migrations" / "env.py").read_text(encoding="utf-8")
    assert "from app.core.config import settings" in content
    assert "settings.DATABASE_URL" in content
    assert "target_metadata = Base.metadata" in content
    assert "from app.models import" in content


def test_initial_migration_declares_expected_tables() -> None:
    content = INITIAL_MIGRATION.read_text(encoding="utf-8")
    for table_name in (
        "users",
        "greenhouses",
        "greenhouse_blocks",
        "sensor_measurements",
        "tariffs",
        "recommendations",
    ):
        assert f'"{table_name}"' in content
        assert "op.create_table(" in content

    assert "alembic upgrade" not in content
    assert "postgresql+psycopg://" not in content


def test_model_and_migration_email_constraint_match() -> None:
    table = Base.metadata.tables["users"]
    unique_constraints = [
        constraint
        for constraint in table.constraints
        if isinstance(constraint, UniqueConstraint)
    ]
    migration = INITIAL_MIGRATION.read_text(encoding="utf-8")

    assert len(unique_constraints) == 1
    assert unique_constraints[0].name == "uq_users_email"
    assert 'sa.UniqueConstraint("email", name="uq_users_email")' in migration
    assert "ix_users_email" not in migration
    assert 'op.create_index("ix_users_email"' not in migration
    assert migration.count("UniqueConstraint(") == 1
    assert [index for index in table.indexes if index.unique] == []


def test_migration_recommendation_statuses_match_model() -> None:
    migration = INITIAL_MIGRATION.read_text(encoding="utf-8")
    expected_sql = (
        "status IN ('pending', 'approved', 'applied', 'rejected', 'postponed', 'expired')"
    )
    table = Base.metadata.tables["recommendations"]
    model_checks = [
        str(constraint.sqltext)
        for constraint in table.constraints
        if isinstance(constraint, CheckConstraint) and constraint.name == "ck_recommendations_status"
    ]

    assert RECOMMENDATION_STATUSES == EXPECTED_RECOMMENDATION_STATUSES
    assert expected_sql in migration
    assert "completed" not in migration
    assert model_checks == [expected_sql]


def _migration_scripts_content() -> str:
    parts = [
        path.read_text(encoding="utf-8")
        for path in sorted(VERSIONS_DIR.glob("*.py"))
        if path.name != "__init__.py"
    ]
    return "\n".join(parts)


def _created_tables_and_indexes_from_migrations() -> tuple[set[str], set[str]]:
    created_tables: set[str] = set()
    created_indexes: set[str] = set()
    for path in sorted(VERSIONS_DIR.glob("*.py")):
        if path.name == "__init__.py":
            continue
        module = ast.parse(path.read_text(encoding="utf-8"))
        for node in ast.walk(module):
            if not isinstance(node, ast.Call):
                continue
            func = node.func
            if not isinstance(func, ast.Attribute):
                continue
            if func.attr == "create_table" and node.args and isinstance(node.args[0], ast.Constant):
                created_tables.add(node.args[0].value)
            if func.attr == "create_index" and node.args and isinstance(node.args[0], ast.Constant):
                created_indexes.add(node.args[0].value)
    return created_tables, created_indexes


def test_migration_matches_model_metadata() -> None:
    migration = _migration_scripts_content()
    created_tables, created_indexes = _created_tables_and_indexes_from_migrations()

    model_tables = set(Base.metadata.tables)
    model_indexes = {index.name for table in Base.metadata.tables.values() for index in table.indexes}

    assert created_tables == model_tables
    assert created_indexes == model_indexes
    assert "uq_users_email" in migration
    assert "ck_recommendations_status" in migration
    for table in Base.metadata.tables.values():
        for column in table.columns:
            assert f'"{column.name}"' in migration
