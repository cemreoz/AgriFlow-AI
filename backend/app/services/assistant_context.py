from datetime import UTC, datetime, timedelta
from typing import Any
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.recommendation_rules import MEASUREMENT_MAX_AGE_HOURS, OPEN_RECOMMENDATION_STATUSES
from app.models.greenhouse import GreenhouseBlock
from app.models.recommendation import Recommendation
from app.models.sensor import SENSOR_TYPES, SensorMeasurement
from app.models.user import User
from app.services.greenhouse import get_owned_greenhouse
from app.services.savings import _as_utc, select_tariff


def _now() -> datetime:
    return datetime.now(UTC)


def is_measurement_fresh(recorded_at: datetime, now: datetime) -> bool:
    recorded = _as_utc(recorded_at)
    if recorded > now:
        return False
    return recorded >= now - timedelta(hours=MEASUREMENT_MAX_AGE_HOURS)


def _latest_measurement(
    measurements: list[SensorMeasurement],
    sensor_type: str,
    *,
    block_id: UUID | None = None,
) -> SensorMeasurement | None:
    candidates = [
        item
        for item in measurements
        if item.sensor_type == sensor_type and item.block_id == block_id
    ]
    if not candidates:
        return None
    return max(candidates, key=lambda item: _as_utc(item.recorded_at))


def _measurement_slot(
    measurement: SensorMeasurement | None,
    now: datetime,
) -> dict[str, Any] | None:
    if measurement is None:
        return None
    fresh = is_measurement_fresh(measurement.recorded_at, now)
    return {
        "value": str(measurement.value),
        "unit": measurement.unit,
        "recorded_at": _as_utc(measurement.recorded_at).isoformat(),
        "fresh": fresh,
        "source": measurement.source,
        "block_id": str(measurement.block_id) if measurement.block_id else None,
    }


def _count_last_24h(
    measurements: list[SensorMeasurement],
    sensor_type: str,
    now: datetime,
    *,
    block_id: UUID | None = None,
) -> int:
    window_start = now - timedelta(hours=MEASUREMENT_MAX_AGE_HOURS)
    return sum(
        1
        for item in measurements
        if item.sensor_type == sensor_type
        and item.block_id == block_id
        and window_start <= _as_utc(item.recorded_at) <= now
    )


def build_greenhouse_assistant_context(
    db: Session,
    user: User,
    greenhouse_id: UUID,
    *,
    now: datetime | None = None,
) -> dict[str, Any]:
    greenhouse = get_owned_greenhouse(db, greenhouse_id, user.id)
    current = now or _now()

    measurements = list(
        db.scalars(
            select(SensorMeasurement).where(SensorMeasurement.greenhouse_id == greenhouse.id)
        ).all()
    )
    blocks = list(
        db.scalars(
            select(GreenhouseBlock)
            .where(GreenhouseBlock.greenhouse_id == greenhouse.id)
            .order_by(GreenhouseBlock.created_at.asc())
        ).all()
    )
    open_recs = list(
        db.scalars(
            select(Recommendation)
            .where(
                Recommendation.greenhouse_id == greenhouse.id,
                Recommendation.status.in_(OPEN_RECOMMENDATION_STATUSES),
            )
            .order_by(Recommendation.created_at.desc())
        ).all()
    )
    tariff = select_tariff(db, user, greenhouse.id)

    sensor_readings: dict[str, Any] = {}
    for sensor_type in SENSOR_TYPES:
        latest = _latest_measurement(measurements, sensor_type, block_id=None)
        sensor_readings[sensor_type] = {
            "latest": _measurement_slot(latest, current),
            "count_last_24h": _count_last_24h(measurements, sensor_type, current, block_id=None),
        }

    block_readings: list[dict[str, Any]] = []
    for block in blocks:
        moisture_latest = _latest_measurement(measurements, "soil_moisture", block_id=block.id)
        block_readings.append(
            {
                "id": str(block.id),
                "name": block.name,
                "crop_type": block.crop_type,
                "status": block.status,
                "soil_moisture": {
                    "latest": _measurement_slot(moisture_latest, current),
                    "count_last_24h": _count_last_24h(
                        measurements, "soil_moisture", current, block_id=block.id
                    ),
                },
            }
        )

    tariff_payload: dict[str, Any] | None = None
    if tariff is not None:
        tariff_payload = {
            "tariff_name": tariff.tariff_name,
            "currency": tariff.currency,
            "day_price": str(tariff.day_price),
            "peak_price": str(tariff.peak_price),
            "night_price": str(tariff.night_price),
            "scope": "greenhouse" if tariff.greenhouse_id else "global",
        }

    return {
        "freshness_window_hours": MEASUREMENT_MAX_AGE_HOURS,
        "generated_at": current.isoformat(),
        "greenhouse": {
            "id": str(greenhouse.id),
            "name": greenhouse.name,
            "location": greenhouse.location,
            "area": str(greenhouse.area),
            "crop_type": greenhouse.crop_type,
            "growth_stage": greenhouse.growth_stage,
            "status": greenhouse.status,
        },
        "blocks": [
            {
                "id": str(block.id),
                "name": block.name,
                "area": str(block.area),
                "crop_type": block.crop_type,
                "status": block.status,
            }
            for block in blocks
        ],
        "sensor_types": list(SENSOR_TYPES),
        "sensors": sensor_readings,
        "block_sensors": block_readings,
        "open_recommendations": [
            {
                "id": str(item.id),
                "title": item.title,
                "status": item.status,
                "category": item.category,
                "priority": item.priority,
                "reason": item.reason,
            }
            for item in open_recs
        ],
        "tariff": tariff_payload,
    }