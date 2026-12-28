from datetime import UTC, date, datetime, timedelta
from decimal import Decimal
from uuid import UUID
from zoneinfo import ZoneInfo

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.sensor import SensorMeasurement
from app.models.tariff import Tariff
from app.models.user import User
from app.schemas.savings import DailySavingsResponse, DailySavingsRow, SavingsSummary
from app.services.greenhouse import get_owned_greenhouse

TARIFF_TIMEZONE = ZoneInfo("Europe/Istanbul")
DEFAULT_PERIOD_DAYS = 30
MONEY_QUANTUM = Decimal("0.0001")
ENERGY_QUANTUM = Decimal("0.0001")
WATER_QUANTUM = Decimal("0.0001")


def _as_utc(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=UTC)
    return value.astimezone(UTC)


def _as_decimal(value: object) -> Decimal:
    return Decimal(str(value))


def _quantize(value: Decimal, quantum: Decimal) -> Decimal:
    return value.quantize(quantum)


def hour_in_range(hour: int, start: int, end: int) -> bool:
    if start == end:
        return False
    if start < end:
        return start <= hour < end
    return hour >= start or hour < end


def tariff_period_for_hour(hour: int, tariff: Tariff) -> str:
    if hour_in_range(hour, tariff.peak_start, tariff.peak_end):
        return "peak"
    if hour_in_range(hour, tariff.day_start, tariff.day_end):
        return "day"
    return "night"


def price_for_measurement(recorded_at: datetime, tariff: Tariff) -> Decimal:
    local_hour = _as_utc(recorded_at).astimezone(TARIFF_TIMEZONE).hour
    period = tariff_period_for_hour(local_hour, tariff)
    if period == "peak":
        return _as_decimal(tariff.peak_price)
    if period == "day":
        return _as_decimal(tariff.day_price)
    return _as_decimal(tariff.night_price)


def resolve_period(
    start_date: datetime | None,
    end_date: datetime | None,
    now: datetime | None = None,
) -> tuple[datetime, datetime]:
    current = _as_utc(now or datetime.now(UTC))
    period_end = _as_utc(end_date) if end_date is not None else current
    if period_end > current:
        period_end = current
    period_start = (
        _as_utc(start_date)
        if start_date is not None
        else period_end - timedelta(days=DEFAULT_PERIOD_DAYS)
    )
    if period_start > period_end:
        period_start = period_end
    return period_start, period_end


def select_tariff(db: Session, user: User, greenhouse_id: UUID) -> Tariff | None:
    greenhouse_tariff = db.scalar(
        select(Tariff)
        .where(
            Tariff.user_id == user.id,
            Tariff.greenhouse_id == greenhouse_id,
        )
        .order_by(Tariff.updated_at.desc(), Tariff.created_at.desc())
    )
    if greenhouse_tariff is not None:
        return greenhouse_tariff

    return db.scalar(
        select(Tariff)
        .where(
            Tariff.user_id == user.id,
            Tariff.greenhouse_id.is_(None),
        )
        .order_by(Tariff.updated_at.desc(), Tariff.created_at.desc())
    )


def _load_measurements(
    db: Session,
    greenhouse_id: UUID,
    period_start: datetime,
    period_end: datetime,
    now: datetime,
) -> list[SensorMeasurement]:
    effective_end = min(period_end, now)
    return list(
        db.scalars(
            select(SensorMeasurement)
            .where(
                SensorMeasurement.greenhouse_id == greenhouse_id,
                SensorMeasurement.sensor_type.in_(("energy_kwh", "water_m3")),
                SensorMeasurement.recorded_at >= period_start,
                SensorMeasurement.recorded_at <= effective_end,
                SensorMeasurement.recorded_at <= now,
            )
            .order_by(SensorMeasurement.recorded_at.asc(), SensorMeasurement.id.asc())
        ).all()
    )


def _data_source(measurements: list[SensorMeasurement]) -> str:
    sources = sorted({item.source for item in measurements})
    if not sources:
        return "none"
    if len(sources) == 1:
        return sources[0]
    return "mixed:" + ",".join(sources)


def _energy_cost(
    measurements: list[SensorMeasurement],
    tariff: Tariff | None,
) -> Decimal | None:
    if tariff is None:
        return None
    total = Decimal("0")
    for item in measurements:
        if item.sensor_type != "energy_kwh":
            continue
        total += _as_decimal(item.value) * price_for_measurement(item.recorded_at, tariff)
    return _quantize(total, MONEY_QUANTUM)


def _sum_sensor(measurements: list[SensorMeasurement], sensor_type: str, quantum: Decimal) -> Decimal:
    total = sum(
        (_as_decimal(item.value) for item in measurements if item.sensor_type == sensor_type),
        Decimal("0"),
    )
    return _quantize(total, quantum)


def _notes(
    *,
    tariff: Tariff | None,
    measurements: list[SensorMeasurement],
    energy_count: int,
    water_count: int,
) -> list[str]:
    notes = [
        "Each energy_kwh and water_m3 measurement is treated as interval consumption, not a cumulative meter reading.",
        "Tariff hours are interpreted in Europe/Istanbul using recorded_at.",
        "Peak hours take precedence over day hours; remaining hours are billed as night.",
        "Hour ranges are half-open and may cross midnight when start > end.",
        "Days without measurements are omitted and are not treated as zero real consumption.",
        "Future measurements are excluded from the calculation.",
        "Water unit price is not present in the current data model, so water_cost is null.",
        "Estimated savings require a baseline or recommendation comparison; none is available, so estimated_savings is 0.",
    ]
    if tariff is None:
        notes.append("No owned greenhouse or user-level tariff was found; energy_cost was not calculated.")
    else:
        notes.append(
            f"Tariff '{tariff.tariff_name}' was used with day/peak/night prices "
            f"{tariff.day_price}/{tariff.peak_price}/{tariff.night_price} {tariff.currency}."
        )
    if not measurements:
        notes.append("No energy or water measurements were found in the selected period.")
    else:
        notes.append(
            f"Used {energy_count} energy_kwh and {water_count} water_m3 measurements."
        )
    return notes


def get_savings_summary(
    db: Session,
    user: User,
    greenhouse_id: UUID,
    start_date: datetime | None = None,
    end_date: datetime | None = None,
) -> SavingsSummary:
    greenhouse = get_owned_greenhouse(db, greenhouse_id, user.id)
    now = datetime.now(UTC)
    period_start, period_end = resolve_period(start_date, end_date, now)
    measurements = _load_measurements(db, greenhouse.id, period_start, period_end, now)
    tariff = select_tariff(db, user, greenhouse.id)

    energy_measurements = [item for item in measurements if item.sensor_type == "energy_kwh"]
    water_measurements = [item for item in measurements if item.sensor_type == "water_m3"]
    energy_cost = _energy_cost(energy_measurements, tariff)
    currency = tariff.currency if tariff is not None else None

    return SavingsSummary(
        greenhouse_id=greenhouse.id,
        period_start=period_start,
        period_end=period_end,
        energy_consumption_kwh=_sum_sensor(energy_measurements, "energy_kwh", ENERGY_QUANTUM),
        energy_cost=energy_cost,
        energy_currency=currency,
        water_consumption_m3=_sum_sensor(water_measurements, "water_m3", WATER_QUANTUM),
        water_cost=None,
        estimated_savings=Decimal("0.0000"),
        estimated_savings_currency=currency,
        data_source=_data_source(measurements),
        calculation_notes=_notes(
            tariff=tariff,
            measurements=measurements,
            energy_count=len(energy_measurements),
            water_count=len(water_measurements),
        ),
        tariff_id=tariff.id if tariff is not None else None,
    )


def get_daily_savings(
    db: Session,
    user: User,
    greenhouse_id: UUID,
    start_date: datetime | None = None,
    end_date: datetime | None = None,
) -> DailySavingsResponse:
    greenhouse = get_owned_greenhouse(db, greenhouse_id, user.id)
    now = datetime.now(UTC)
    period_start, period_end = resolve_period(start_date, end_date, now)
    measurements = _load_measurements(db, greenhouse.id, period_start, period_end, now)
    tariff = select_tariff(db, user, greenhouse.id)

    grouped: dict[date, list[SensorMeasurement]] = {}
    for item in measurements:
        local_day = _as_utc(item.recorded_at).astimezone(TARIFF_TIMEZONE).date()
        grouped.setdefault(local_day, []).append(item)

    days: list[DailySavingsRow] = []
    for day in sorted(grouped):
        day_measurements = grouped[day]
        days.append(
            DailySavingsRow(
                date=day,
                energy_consumption_kwh=_sum_sensor(day_measurements, "energy_kwh", ENERGY_QUANTUM),
                energy_cost=_energy_cost(day_measurements, tariff),
                water_consumption_m3=_sum_sensor(day_measurements, "water_m3", WATER_QUANTUM),
                water_cost=None,
            )
        )

    notes = [
        "Daily rows include only dates that have energy_kwh or water_m3 measurements.",
        "Days without measurements are not filled with assumed consumption.",
    ]
    if tariff is None:
        notes.append("No owned tariff was found; daily energy_cost values are null.")

    return DailySavingsResponse(
        greenhouse_id=greenhouse.id,
        period_start=period_start,
        period_end=period_end,
        energy_currency=tariff.currency if tariff is not None else None,
        days=days,
        calculation_notes=notes,
    )
