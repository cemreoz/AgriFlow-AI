from datetime import datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.greenhouse import _coerce_decimal

SensorType = Literal[
    "temperature",
    "humidity",
    "co2",
    "soil_moisture",
    "vpd",
    "energy_kwh",
    "water_m3",
]
MeasurementSource = Literal["csv", "demo", "manual"]

DEFAULT_MEASUREMENT_LIMIT = 100
MAX_MEASUREMENT_LIMIT = 1000


class MeasurementCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    sensor_type: SensorType
    value: Decimal = Field(max_digits=14, decimal_places=4)
    unit: str = Field(min_length=1, max_length=32)
    recorded_at: datetime
    block_id: UUID | None = None

    @field_validator("unit")
    @classmethod
    def validate_unit(cls, value: str) -> str:
        unit = value.strip()
        if not unit:
            raise ValueError("unit cannot be empty")
        return unit

    @field_validator("value", mode="before")
    @classmethod
    def validate_value(cls, value: object) -> object:
        return _coerce_decimal(value)


class MeasurementPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    greenhouse_id: UUID
    block_id: UUID | None
    sensor_type: SensorType
    value: Decimal
    unit: str
    recorded_at: datetime
    source: MeasurementSource


class CsvRowError(BaseModel):
    row: int
    detail: str


class CsvImportResult(BaseModel):
    imported: int
    failed: int
    errors: list[CsvRowError]
