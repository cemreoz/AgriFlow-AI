from uuid import UUID

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.tariff import TariffCreate, TariffPublic, TariffUpdate
from app.services.tariff import (
    create_tariff,
    delete_tariff,
    get_tariff,
    list_tariffs,
    update_tariff,
)

router = APIRouter(prefix="/tariffs", tags=["tariffs"])


@router.get("", response_model=list[TariffPublic])
def list_tariffs_endpoint(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[TariffPublic]:
    return list_tariffs(db, current_user)


@router.post("", response_model=TariffPublic, status_code=status.HTTP_201_CREATED)
def create_tariff_endpoint(
    payload: TariffCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> TariffPublic:
    return create_tariff(db, current_user, payload)


@router.get("/{tariff_id}", response_model=TariffPublic)
def get_tariff_endpoint(
    tariff_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> TariffPublic:
    return get_tariff(db, current_user, tariff_id)


@router.patch("/{tariff_id}", response_model=TariffPublic)
def update_tariff_endpoint(
    tariff_id: UUID,
    payload: TariffUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> TariffPublic:
    return update_tariff(db, current_user, tariff_id, payload)


@router.delete("/{tariff_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_tariff_endpoint(
    tariff_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    delete_tariff(db, current_user, tariff_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
