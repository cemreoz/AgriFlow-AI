from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.savings import DailySavingsResponse, SavingsSummary
from app.services.savings import get_daily_savings, get_savings_summary

router = APIRouter(prefix="/greenhouses", tags=["savings"])


@router.get("/{greenhouse_id}/savings/summary", response_model=SavingsSummary)
def savings_summary_endpoint(
    greenhouse_id: UUID,
    start_date: datetime | None = Query(default=None),
    end_date: datetime | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> SavingsSummary:
    return get_savings_summary(
        db,
        current_user,
        greenhouse_id,
        start_date=start_date,
        end_date=end_date,
    )


@router.get("/{greenhouse_id}/savings/daily", response_model=DailySavingsResponse)
def savings_daily_endpoint(
    greenhouse_id: UUID,
    start_date: datetime | None = Query(default=None),
    end_date: datetime | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DailySavingsResponse:
    return get_daily_savings(
        db,
        current_user,
        greenhouse_id,
        start_date=start_date,
        end_date=end_date,
    )
