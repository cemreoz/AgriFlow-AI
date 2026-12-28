from datetime import datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

RecommendationStatus = Literal[
    "pending",
    "approved",
    "applied",
    "rejected",
    "postponed",
    "expired",
]
RecommendationPriority = Literal["yüksek", "orta", "düşük"]
RecommendationCategory = Literal["energy", "irrigation", "climate", "other"]


class RecommendationPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    greenhouse_id: UUID
    block_id: UUID | None
    title: str
    description: str
    reason: str | None
    category: RecommendationCategory
    priority: RecommendationPriority
    status: RecommendationStatus
    estimated_savings: Decimal
    currency: str
    yield_impact_percent: Decimal | None
    confidence: int | None
    valid_until: datetime | None
    sensor_inputs: list[str]
    created_at: datetime
    updated_at: datetime


class RecommendationStatusUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: RecommendationStatus


class RecommendationGenerateResult(BaseModel):
    greenhouse_id: UUID
    created_count: int
    existing_count: int
    recommendations: list[RecommendationPublic] = Field(default_factory=list)
