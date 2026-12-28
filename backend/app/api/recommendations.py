from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.recommendation import (
    RecommendationGenerateResult,
    RecommendationPublic,
    RecommendationStatusUpdate,
)
from app.services.recommendation import (
    generate_recommendations,
    get_recommendation,
    list_recommendations,
    update_recommendation_status,
)

router = APIRouter(prefix="/greenhouses", tags=["recommendations"])


@router.post(
    "/{greenhouse_id}/recommendations/generate",
    response_model=RecommendationGenerateResult,
)
def generate_recommendations_endpoint(
    greenhouse_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> RecommendationGenerateResult:
    return generate_recommendations(db, current_user, greenhouse_id)


@router.get(
    "/{greenhouse_id}/recommendations",
    response_model=list[RecommendationPublic],
)
def list_recommendations_endpoint(
    greenhouse_id: UUID,
    status: str | None = Query(default=None),
    category: str | None = Query(default=None),
    priority: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[RecommendationPublic]:
    return list_recommendations(
        db,
        current_user,
        greenhouse_id,
        status_filter=status,
        category=category,
        priority=priority,
    )


@router.get(
    "/{greenhouse_id}/recommendations/{recommendation_id}",
    response_model=RecommendationPublic,
)
def get_recommendation_endpoint(
    greenhouse_id: UUID,
    recommendation_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> RecommendationPublic:
    return get_recommendation(db, current_user, greenhouse_id, recommendation_id)


@router.patch(
    "/{greenhouse_id}/recommendations/{recommendation_id}",
    response_model=RecommendationPublic,
)
def update_recommendation_endpoint(
    greenhouse_id: UUID,
    recommendation_id: UUID,
    payload: RecommendationStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> RecommendationPublic:
    return update_recommendation_status(
        db,
        current_user,
        greenhouse_id,
        recommendation_id,
        payload,
    )
