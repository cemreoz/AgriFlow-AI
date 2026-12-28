from __future__ import annotations

import uuid
from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, Integer, Numeric, String, Text, Uuid
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base
from app.models.mixins import TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.models.greenhouse import Greenhouse, GreenhouseBlock

RECOMMENDATION_STATUSES = (
    "pending",
    "approved",
    "applied",
    "rejected",
    "postponed",
    "expired",
)
RECOMMENDATION_PRIORITIES = ("yüksek", "orta", "düşük")
RECOMMENDATION_CATEGORIES = ("energy", "irrigation", "climate", "other")


class Recommendation(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "recommendations"
    __table_args__ = (
        CheckConstraint(
            "status IN ('pending', 'approved', 'applied', 'rejected', 'postponed', 'expired')",
            name="ck_recommendations_status",
        ),
        CheckConstraint(
            "priority IN ('yüksek', 'orta', 'düşük')",
            name="ck_recommendations_priority",
        ),
        CheckConstraint(
            "category IN ('energy', 'irrigation', 'climate', 'other')",
            name="ck_recommendations_category",
        ),
        Index("ix_recommendations_greenhouse_status", "greenhouse_id", "status"),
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
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    category: Mapped[str] = mapped_column(String(32), nullable=False, default="other", server_default="other")
    priority: Mapped[str] = mapped_column(String(16), nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="pending", server_default="pending")
    estimated_savings: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False, default=0, server_default="0")
    currency: Mapped[str] = mapped_column(String(3), nullable=False, default="TRY", server_default="TRY")
    yield_impact_percent: Mapped[Decimal | None] = mapped_column(Numeric(6, 2), nullable=True)
    confidence: Mapped[int | None] = mapped_column(Integer, nullable=True)
    valid_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    sensor_inputs: Mapped[list[str]] = mapped_column(JSONB, nullable=False, default=list, server_default="[]")

    greenhouse: Mapped[Greenhouse] = relationship(back_populates="recommendations")
    block: Mapped[GreenhouseBlock | None] = relationship(back_populates="recommendations")
