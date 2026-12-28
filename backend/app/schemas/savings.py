from datetime import date, datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field


class SavingsSummary(BaseModel):
    greenhouse_id: UUID
    period_start: datetime
    period_end: datetime
    energy_consumption_kwh: Decimal
    energy_cost: Decimal | None
    energy_currency: str | None
    water_consumption_m3: Decimal
    water_cost: Decimal | None
    estimated_savings: Decimal | None
    estimated_savings_currency: str | None
    data_source: str
    calculation_notes: list[str]
    tariff_id: UUID | None = None


class DailySavingsRow(BaseModel):
    date: date
    energy_consumption_kwh: Decimal
    energy_cost: Decimal | None
    water_consumption_m3: Decimal
    water_cost: Decimal | None = None


class DailySavingsResponse(BaseModel):
    greenhouse_id: UUID
    period_start: datetime
    period_end: datetime
    energy_currency: str | None
    days: list[DailySavingsRow]
    calculation_notes: list[str] = Field(default_factory=list)
