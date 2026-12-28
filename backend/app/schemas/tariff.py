from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.greenhouse import _coerce_decimal


def _strip_required(value: str, field_name: str) -> str:
    cleaned = value.strip()
    if not cleaned:
        raise ValueError(f"{field_name} cannot be empty")
    return cleaned


class TariffCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    tariff_name: str = Field(min_length=1, max_length=120)
    tariff_type: str = Field(default="time_of_use", min_length=1, max_length=64)
    greenhouse_id: UUID | None = None
    unit_price: Decimal | None = Field(default=None, ge=0, max_digits=10, decimal_places=4)
    day_price: Decimal = Field(ge=0, max_digits=10, decimal_places=4)
    peak_price: Decimal = Field(ge=0, max_digits=10, decimal_places=4)
    night_price: Decimal = Field(ge=0, max_digits=10, decimal_places=4)
    currency: str = Field(default="TRY", min_length=3, max_length=3)
    day_start: int = Field(default=6, ge=0, le=23)
    day_end: int = Field(default=17, ge=0, le=23)
    peak_start: int = Field(default=17, ge=0, le=23)
    peak_end: int = Field(default=22, ge=0, le=23)

    @field_validator("tariff_name", "tariff_type")
    @classmethod
    def validate_required_text(cls, value: str, info) -> str:
        return _strip_required(value, info.field_name)

    @field_validator("currency")
    @classmethod
    def validate_currency(cls, value: str) -> str:
        currency = value.strip().upper()
        if len(currency) != 3 or not currency.isalpha():
            raise ValueError("currency must be a 3-letter code")
        return currency

    @field_validator("unit_price", "day_price", "peak_price", "night_price", mode="before")
    @classmethod
    def validate_price(cls, value: object) -> object:
        return _coerce_decimal(value)


class TariffUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    tariff_name: str | None = Field(default=None, min_length=1, max_length=120)
    tariff_type: str | None = Field(default=None, min_length=1, max_length=64)
    greenhouse_id: UUID | None = None
    unit_price: Decimal | None = Field(default=None, ge=0, max_digits=10, decimal_places=4)
    day_price: Decimal | None = Field(default=None, ge=0, max_digits=10, decimal_places=4)
    peak_price: Decimal | None = Field(default=None, ge=0, max_digits=10, decimal_places=4)
    night_price: Decimal | None = Field(default=None, ge=0, max_digits=10, decimal_places=4)
    currency: str | None = Field(default=None, min_length=3, max_length=3)
    day_start: int | None = Field(default=None, ge=0, le=23)
    day_end: int | None = Field(default=None, ge=0, le=23)
    peak_start: int | None = Field(default=None, ge=0, le=23)
    peak_end: int | None = Field(default=None, ge=0, le=23)

    @field_validator("tariff_name", "tariff_type")
    @classmethod
    def validate_required_text(cls, value: str | None, info) -> str | None:
        if value is None:
            raise ValueError(f"{info.field_name} cannot be null")
        return _strip_required(value, info.field_name)

    @field_validator("currency")
    @classmethod
    def validate_currency(cls, value: str | None) -> str | None:
        if value is None:
            raise ValueError("currency cannot be null")
        currency = value.strip().upper()
        if len(currency) != 3 or not currency.isalpha():
            raise ValueError("currency must be a 3-letter code")
        return currency

    @field_validator("day_price", "peak_price", "night_price")
    @classmethod
    def validate_required_price(cls, value: Decimal | None, info) -> Decimal | None:
        if value is None:
            raise ValueError(f"{info.field_name} cannot be null")
        return value

    @field_validator("day_start", "day_end", "peak_start", "peak_end")
    @classmethod
    def validate_hour(cls, value: int | None, info) -> int | None:
        if value is None:
            raise ValueError(f"{info.field_name} cannot be null")
        return value

    @field_validator("unit_price", "day_price", "peak_price", "night_price", mode="before")
    @classmethod
    def validate_price(cls, value: object) -> object:
        return _coerce_decimal(value)


class TariffPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    greenhouse_id: UUID | None
    tariff_name: str
    tariff_type: str
    unit_price: Decimal | None
    day_price: Decimal
    peak_price: Decimal
    night_price: Decimal
    currency: str
    day_start: int
    day_end: int
    peak_start: int
    peak_end: int
    created_at: datetime
    updated_at: datetime
