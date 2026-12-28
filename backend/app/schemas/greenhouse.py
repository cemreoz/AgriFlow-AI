from datetime import datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

HealthStatus = Literal["optimal", "normal", "warning", "critical"]


def _strip_required(value: str, field_name: str) -> str:
    cleaned = value.strip()
    if not cleaned:
        raise ValueError(f"{field_name} cannot be empty")
    return cleaned


def _strip_optional(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip()
    return cleaned or None


def _coerce_decimal(value: object) -> object:
    if isinstance(value, float):
        return Decimal(str(value))
    if isinstance(value, str):
        return value.strip()
    return value


class GreenhouseCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=255)
    location: str = Field(min_length=1, max_length=255)
    area: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    crop_type: str = Field(min_length=1, max_length=120)
    growth_stage: str | None = Field(default=None, max_length=120)
    status: HealthStatus = "normal"

    @field_validator("name", "location", "crop_type")
    @classmethod
    def validate_required_text(cls, value: str, info) -> str:
        return _strip_required(value, info.field_name)

    @field_validator("growth_stage")
    @classmethod
    def validate_growth_stage(cls, value: str | None) -> str | None:
        return _strip_optional(value)

    @field_validator("area", mode="before")
    @classmethod
    def validate_area(cls, value: object) -> object:
        return _coerce_decimal(value)


class GreenhouseUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str | None = Field(default=None, min_length=1, max_length=255)
    location: str | None = Field(default=None, min_length=1, max_length=255)
    area: Decimal | None = Field(default=None, gt=0, max_digits=12, decimal_places=2)
    crop_type: str | None = Field(default=None, min_length=1, max_length=120)
    growth_stage: str | None = Field(default=None, max_length=120)
    status: HealthStatus | None = None

    @field_validator("name", "location", "crop_type")
    @classmethod
    def validate_required_text(cls, value: str | None, info) -> str | None:
        if value is None:
            raise ValueError(f"{info.field_name} cannot be null")
        return _strip_required(value, info.field_name)

    @field_validator("growth_stage")
    @classmethod
    def validate_growth_stage(cls, value: str | None) -> str | None:
        return _strip_optional(value)

    @field_validator("area", mode="before")
    @classmethod
    def validate_area(cls, value: object) -> object:
        return _coerce_decimal(value)

    @field_validator("status")
    @classmethod
    def validate_status(cls, value: HealthStatus | None) -> HealthStatus | None:
        if value is None:
            raise ValueError("status cannot be null")
        return value


class GreenhousePublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    name: str
    location: str
    area: Decimal
    crop_type: str
    growth_stage: str | None
    status: HealthStatus
    created_at: datetime
    updated_at: datetime


class BlockCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=255)
    area: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    crop_type: str | None = Field(default=None, max_length=120)
    status: HealthStatus = "normal"
    last_irrigation_at: datetime | None = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        return _strip_required(value, "name")

    @field_validator("crop_type")
    @classmethod
    def validate_crop_type(cls, value: str | None) -> str | None:
        return _strip_optional(value)

    @field_validator("area", mode="before")
    @classmethod
    def validate_area(cls, value: object) -> object:
        return _coerce_decimal(value)


class BlockUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str | None = Field(default=None, min_length=1, max_length=255)
    area: Decimal | None = Field(default=None, gt=0, max_digits=12, decimal_places=2)
    crop_type: str | None = Field(default=None, max_length=120)
    status: HealthStatus | None = None
    last_irrigation_at: datetime | None = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str | None) -> str | None:
        if value is None:
            raise ValueError("name cannot be null")
        return _strip_required(value, "name")

    @field_validator("crop_type")
    @classmethod
    def validate_crop_type(cls, value: str | None) -> str | None:
        return _strip_optional(value)

    @field_validator("area", mode="before")
    @classmethod
    def validate_area(cls, value: object) -> object:
        return _coerce_decimal(value)

    @field_validator("status")
    @classmethod
    def validate_status(cls, value: HealthStatus | None) -> HealthStatus | None:
        if value is None:
            raise ValueError("status cannot be null")
        return value


class BlockPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    greenhouse_id: UUID
    name: str
    area: Decimal
    crop_type: str | None
    status: HealthStatus
    last_irrigation_at: datetime | None
    created_at: datetime
    updated_at: datetime
