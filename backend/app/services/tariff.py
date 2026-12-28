from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.models.tariff import Tariff
from app.models.user import User
from app.schemas.tariff import TariffCreate, TariffPublic, TariffUpdate
from app.services.greenhouse import get_owned_greenhouse

TARIFF_NOT_FOUND = "Tariff not found"


def _tariff_not_found() -> HTTPException:
    return HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=TARIFF_NOT_FOUND)


def get_owned_tariff(db: Session, tariff_id: UUID, user_id: UUID) -> Tariff:
    tariff = db.scalar(
        select(Tariff).where(
            Tariff.id == tariff_id,
            Tariff.user_id == user_id,
        )
    )
    if tariff is None:
        raise _tariff_not_found()
    return tariff


def _resolve_greenhouse_id(
    db: Session,
    user: User,
    greenhouse_id: UUID | None,
) -> UUID | None:
    if greenhouse_id is None:
        return None
    greenhouse = get_owned_greenhouse(db, greenhouse_id, user.id)
    return greenhouse.id


def create_tariff(db: Session, user: User, payload: TariffCreate) -> TariffPublic:
    tariff = Tariff(
        user_id=user.id,
        greenhouse_id=_resolve_greenhouse_id(db, user, payload.greenhouse_id),
        tariff_name=payload.tariff_name,
        tariff_type=payload.tariff_type,
        unit_price=payload.unit_price,
        day_price=payload.day_price,
        peak_price=payload.peak_price,
        night_price=payload.night_price,
        currency=payload.currency,
        day_start=payload.day_start,
        day_end=payload.day_end,
        peak_start=payload.peak_start,
        peak_end=payload.peak_end,
    )
    db.add(tariff)
    db.commit()
    db.refresh(tariff)
    return TariffPublic.model_validate(tariff)


def list_tariffs(db: Session, user: User) -> list[TariffPublic]:
    tariffs = db.scalars(
        select(Tariff)
        .where(Tariff.user_id == user.id)
        .order_by(Tariff.created_at.asc())
    ).all()
    return [TariffPublic.model_validate(item) for item in tariffs]


def get_tariff(db: Session, user: User, tariff_id: UUID) -> TariffPublic:
    tariff = get_owned_tariff(db, tariff_id, user.id)
    return TariffPublic.model_validate(tariff)


def update_tariff(
    db: Session,
    user: User,
    tariff_id: UUID,
    payload: TariffUpdate,
) -> TariffPublic:
    tariff = get_owned_tariff(db, tariff_id, user.id)
    updates = payload.model_dump(exclude_unset=True)
    if "greenhouse_id" in updates:
        updates["greenhouse_id"] = _resolve_greenhouse_id(db, user, updates["greenhouse_id"])
    for field, value in updates.items():
        setattr(tariff, field, value)
    db.commit()
    db.refresh(tariff)
    return TariffPublic.model_validate(tariff)


def delete_tariff(db: Session, user: User, tariff_id: UUID) -> None:
    tariff = get_owned_tariff(db, tariff_id, user.id)
    db.execute(
        delete(Tariff).where(
            Tariff.id == tariff.id,
            Tariff.user_id == user.id,
        )
    )
    db.commit()
