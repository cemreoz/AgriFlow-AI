from __future__ import annotations

import uuid
from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, ForeignKey, Numeric, SmallInteger, String, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base
from app.models.mixins import TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.models.greenhouse import Greenhouse
    from app.models.user import User


class Tariff(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "tariffs"
    __table_args__ = (
        CheckConstraint("day_start >= 0 AND day_start <= 23", name="ck_tariffs_day_start"),
        CheckConstraint("day_end >= 0 AND day_end <= 23", name="ck_tariffs_day_end"),
        CheckConstraint("peak_start >= 0 AND peak_start <= 23", name="ck_tariffs_peak_start"),
        CheckConstraint("peak_end >= 0 AND peak_end <= 23", name="ck_tariffs_peak_end"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    greenhouse_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("greenhouses.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    tariff_name: Mapped[str] = mapped_column(String(120), nullable=False)
    tariff_type: Mapped[str] = mapped_column(
        String(64),
        nullable=False,
        default="time_of_use",
        server_default="time_of_use",
    )
    unit_price: Mapped[Decimal | None] = mapped_column(Numeric(10, 4), nullable=True)
    day_price: Mapped[Decimal] = mapped_column(Numeric(10, 4), nullable=False)
    peak_price: Mapped[Decimal] = mapped_column(Numeric(10, 4), nullable=False)
    night_price: Mapped[Decimal] = mapped_column(Numeric(10, 4), nullable=False)
    currency: Mapped[str] = mapped_column(String(3), nullable=False, default="TRY", server_default="TRY")
    day_start: Mapped[int] = mapped_column(SmallInteger, nullable=False, default=6, server_default="6")
    day_end: Mapped[int] = mapped_column(SmallInteger, nullable=False, default=17, server_default="17")
    peak_start: Mapped[int] = mapped_column(SmallInteger, nullable=False, default=17, server_default="17")
    peak_end: Mapped[int] = mapped_column(SmallInteger, nullable=False, default=22, server_default="22")

    user: Mapped[User] = relationship(back_populates="tariffs")
    greenhouse: Mapped[Greenhouse | None] = relationship(back_populates="tariffs")
