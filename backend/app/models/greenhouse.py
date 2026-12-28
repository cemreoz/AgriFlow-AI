from __future__ import annotations

import uuid
from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Numeric, String, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base
from app.models.mixins import TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.models.recommendation import Recommendation
    from app.models.sensor import SensorMeasurement
    from app.models.tariff import Tariff
    from app.models.user import User

HEALTH_STATUSES = ("optimal", "normal", "warning", "critical")


class Greenhouse(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "greenhouses"
    __table_args__ = (
        CheckConstraint(
            "status IN ('optimal', 'normal', 'warning', 'critical')",
            name="ck_greenhouses_status",
        ),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    location: Mapped[str] = mapped_column(String(255), nullable=False)
    area: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    crop_type: Mapped[str] = mapped_column(String(120), nullable=False)
    growth_stage: Mapped[str | None] = mapped_column(String(120), nullable=True)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="normal", server_default="normal")

    owner: Mapped[User] = relationship(back_populates="greenhouses")
    blocks: Mapped[list[GreenhouseBlock]] = relationship(
        back_populates="greenhouse",
        cascade="all, delete-orphan",
    )
    measurements: Mapped[list[SensorMeasurement]] = relationship(
        back_populates="greenhouse",
        cascade="all, delete-orphan",
    )
    recommendations: Mapped[list[Recommendation]] = relationship(
        back_populates="greenhouse",
        cascade="all, delete-orphan",
    )
    tariffs: Mapped[list[Tariff]] = relationship(back_populates="greenhouse")


class GreenhouseBlock(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "greenhouse_blocks"
    __table_args__ = (
        CheckConstraint(
            "status IN ('optimal', 'normal', 'warning', 'critical')",
            name="ck_greenhouse_blocks_status",
        ),
    )

    greenhouse_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("greenhouses.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    area: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    crop_type: Mapped[str | None] = mapped_column(String(120), nullable=True)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="normal", server_default="normal")
    last_irrigation_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    greenhouse: Mapped[Greenhouse] = relationship(back_populates="blocks")
    measurements: Mapped[list[SensorMeasurement]] = relationship(back_populates="block")
    recommendations: Mapped[list[Recommendation]] = relationship(back_populates="block")
