"""Initial AgriFlow AI schema.

Revision ID: 20261227_0001
Revises:
Create Date: 2026-12-27 13:09:00

"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "20261227_0001"
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("full_name", sa.String(length=255), nullable=False),
        sa.Column("email", sa.String(length=320), nullable=False),
        sa.Column("hashed_password", sa.String(length=255), nullable=False),
        sa.Column("is_active", sa.Boolean(), server_default="true", nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("email", name="uq_users_email"),
    )

    op.create_table(
        "greenhouses",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("location", sa.String(length=255), nullable=False),
        sa.Column("area", sa.Numeric(precision=12, scale=2), nullable=False),
        sa.Column("crop_type", sa.String(length=120), nullable=False),
        sa.Column("growth_stage", sa.String(length=120), nullable=True),
        sa.Column("status", sa.String(length=32), server_default="normal", nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.CheckConstraint(
            "status IN ('optimal', 'normal', 'warning', 'critical')",
            name="ck_greenhouses_status",
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_greenhouses_user_id", "greenhouses", ["user_id"], unique=False)

    op.create_table(
        "greenhouse_blocks",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("greenhouse_id", sa.Uuid(), nullable=False),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("area", sa.Numeric(precision=12, scale=2), nullable=False),
        sa.Column("crop_type", sa.String(length=120), nullable=True),
        sa.Column("status", sa.String(length=32), server_default="normal", nullable=False),
        sa.Column("last_irrigation_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.CheckConstraint(
            "status IN ('optimal', 'normal', 'warning', 'critical')",
            name="ck_greenhouse_blocks_status",
        ),
        sa.ForeignKeyConstraint(["greenhouse_id"], ["greenhouses.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_greenhouse_blocks_greenhouse_id", "greenhouse_blocks", ["greenhouse_id"], unique=False)

    op.create_table(
        "sensor_measurements",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("greenhouse_id", sa.Uuid(), nullable=False),
        sa.Column("block_id", sa.Uuid(), nullable=True),
        sa.Column("sensor_type", sa.String(length=64), nullable=False),
        sa.Column("value", sa.Numeric(precision=14, scale=4), nullable=False),
        sa.Column("unit", sa.String(length=32), nullable=False),
        sa.Column("recorded_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("source", sa.String(length=32), server_default="manual", nullable=False),
        sa.CheckConstraint(
            "source IN ('csv', 'demo', 'manual')",
            name="ck_sensor_measurements_source",
        ),
        sa.ForeignKeyConstraint(["block_id"], ["greenhouse_blocks.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["greenhouse_id"], ["greenhouses.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_sensor_measurements_block_id", "sensor_measurements", ["block_id"], unique=False)
    op.create_index("ix_sensor_measurements_greenhouse_id", "sensor_measurements", ["greenhouse_id"], unique=False)
    op.create_index("ix_sensor_measurements_recorded_at", "sensor_measurements", ["recorded_at"], unique=False)
    op.create_index(
        "ix_sensor_measurements_block_recorded_at",
        "sensor_measurements",
        ["block_id", "recorded_at"],
        unique=False,
    )
    op.create_index(
        "ix_sensor_measurements_greenhouse_recorded_at",
        "sensor_measurements",
        ["greenhouse_id", "recorded_at"],
        unique=False,
    )
    op.create_index(
        "ix_sensor_measurements_type_recorded_at",
        "sensor_measurements",
        ["sensor_type", "recorded_at"],
        unique=False,
    )

    op.create_table(
        "tariffs",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("greenhouse_id", sa.Uuid(), nullable=True),
        sa.Column("tariff_name", sa.String(length=120), nullable=False),
        sa.Column("tariff_type", sa.String(length=64), server_default="time_of_use", nullable=False),
        sa.Column("unit_price", sa.Numeric(precision=10, scale=4), nullable=True),
        sa.Column("day_price", sa.Numeric(precision=10, scale=4), nullable=False),
        sa.Column("peak_price", sa.Numeric(precision=10, scale=4), nullable=False),
        sa.Column("night_price", sa.Numeric(precision=10, scale=4), nullable=False),
        sa.Column("currency", sa.String(length=3), server_default="TRY", nullable=False),
        sa.Column("day_start", sa.SmallInteger(), server_default="6", nullable=False),
        sa.Column("day_end", sa.SmallInteger(), server_default="17", nullable=False),
        sa.Column("peak_start", sa.SmallInteger(), server_default="17", nullable=False),
        sa.Column("peak_end", sa.SmallInteger(), server_default="22", nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.CheckConstraint("day_start >= 0 AND day_start <= 23", name="ck_tariffs_day_start"),
        sa.CheckConstraint("day_end >= 0 AND day_end <= 23", name="ck_tariffs_day_end"),
        sa.CheckConstraint("peak_start >= 0 AND peak_start <= 23", name="ck_tariffs_peak_start"),
        sa.CheckConstraint("peak_end >= 0 AND peak_end <= 23", name="ck_tariffs_peak_end"),
        sa.ForeignKeyConstraint(["greenhouse_id"], ["greenhouses.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_tariffs_greenhouse_id", "tariffs", ["greenhouse_id"], unique=False)
    op.create_index("ix_tariffs_user_id", "tariffs", ["user_id"], unique=False)

    op.create_table(
        "recommendations",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("greenhouse_id", sa.Uuid(), nullable=False),
        sa.Column("block_id", sa.Uuid(), nullable=True),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("reason", sa.Text(), nullable=True),
        sa.Column("category", sa.String(length=32), server_default="other", nullable=False),
        sa.Column("priority", sa.String(length=16), nullable=False),
        sa.Column("status", sa.String(length=32), server_default="pending", nullable=False),
        sa.Column("estimated_savings", sa.Numeric(precision=12, scale=2), server_default="0", nullable=False),
        sa.Column("currency", sa.String(length=3), server_default="TRY", nullable=False),
        sa.Column("yield_impact_percent", sa.Numeric(precision=6, scale=2), nullable=True),
        sa.Column("confidence", sa.Integer(), nullable=True),
        sa.Column("valid_until", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "sensor_inputs",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default="[]",
            nullable=False,
        ),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.CheckConstraint(
            "category IN ('energy', 'irrigation', 'climate', 'other')",
            name="ck_recommendations_category",
        ),
        sa.CheckConstraint(
            "priority IN ('yüksek', 'orta', 'düşük')",
            name="ck_recommendations_priority",
        ),
        sa.CheckConstraint(
            "status IN ('pending', 'approved', 'applied', 'rejected', 'postponed', 'expired')",
            name="ck_recommendations_status",
        ),
        sa.ForeignKeyConstraint(["block_id"], ["greenhouse_blocks.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["greenhouse_id"], ["greenhouses.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_recommendations_block_id", "recommendations", ["block_id"], unique=False)
    op.create_index("ix_recommendations_greenhouse_id", "recommendations", ["greenhouse_id"], unique=False)
    op.create_index(
        "ix_recommendations_greenhouse_status",
        "recommendations",
        ["greenhouse_id", "status"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_recommendations_greenhouse_status", table_name="recommendations")
    op.drop_index("ix_recommendations_greenhouse_id", table_name="recommendations")
    op.drop_index("ix_recommendations_block_id", table_name="recommendations")
    op.drop_table("recommendations")
    op.drop_index("ix_tariffs_user_id", table_name="tariffs")
    op.drop_index("ix_tariffs_greenhouse_id", table_name="tariffs")
    op.drop_table("tariffs")
    op.drop_index("ix_sensor_measurements_type_recorded_at", table_name="sensor_measurements")
    op.drop_index("ix_sensor_measurements_greenhouse_recorded_at", table_name="sensor_measurements")
    op.drop_index("ix_sensor_measurements_block_recorded_at", table_name="sensor_measurements")
    op.drop_index("ix_sensor_measurements_recorded_at", table_name="sensor_measurements")
    op.drop_index("ix_sensor_measurements_greenhouse_id", table_name="sensor_measurements")
    op.drop_index("ix_sensor_measurements_block_id", table_name="sensor_measurements")
    op.drop_table("sensor_measurements")
    op.drop_index("ix_greenhouse_blocks_greenhouse_id", table_name="greenhouse_blocks")
    op.drop_table("greenhouse_blocks")
    op.drop_index("ix_greenhouses_user_id", table_name="greenhouses")
    op.drop_table("greenhouses")
    op.drop_table("users")
