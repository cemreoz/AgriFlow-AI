from __future__ import annotations

import uuid
from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, Numeric, String, Uuid, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base
from app.models.mixins import UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.models.greenhouse import Greenhouse, GreenhouseBlock

MEASUREMENT_SOURCES = ("csv", "demo", "manual")
SENSOR_TYPES = (
    "temperature",
    "humidity",
    "co2",
    "soil_moisture",
    "vpd",
    "energy_kwh",
    "water_m3",
)


class SensorMeasurement(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "sensor_measurements"
    __table_args__ = (
        CheckConstraint(
            "source IN ('csv', 'demo', 'manual')",
            name="ck_sensor_measurements_source",
        ),
        Index("ix_sensor_measurements_greenhouse_recorded_at", "greenhouse_id", "recorded_at"),
        Index("ix_sensor_measurements_block_recorded_at", "block_id", "recorded_at"),
        Index("ix_sensor_measurements_type_recorded_at", "sensor_type", "recorded_at"),
    )

    greenhouse_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("greenhouses.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    block_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("greenhouse_blocks.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    sensor_type: Mapped[str] = mapped_column(String(64), nullable=False)
    value: Mapped[Decimal] = mapped_column(Numeric(14, 4), nullable=False)
    unit: Mapped[str] = mapped_column(String(32), nullable=False)
    recorded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        index=True,
    )
    source: Mapped[str] = mapped_column(String(32), nullable=False, default="manual", server_default="manual")

    greenhouse: Mapped[Greenhouse] = relationship(back_populates="measurements")
    block: Mapped[GreenhouseBlock | None] = relationship(back_populates="measurements")
