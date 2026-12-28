from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from decimal import Decimal
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.recommendation_rules import (
    ALLOWED_STATUS_TRANSITIONS,
    CO2_MAX,
    CO2_MIN,
    ENERGY_PEAK_HIGH_KWH,
    HUMIDITY_MAX,
    HUMIDITY_MIN,
    MEASUREMENT_MAX_AGE_HOURS,
    OPEN_RECOMMENDATION_STATUSES,
    RULE_CLIMATE_HUMIDITY,
    RULE_CLIMATE_TEMPERATURE,
    RULE_CLIMATE_VPD,
    RULE_CO2_INSPECT,
    RULE_ENERGY_PEAK_SHIFT,
    RULE_IRRIGATION_LOW_MOISTURE,
    SOIL_MOISTURE_LOW,
    TEMPERATURE_MAX,
    TEMPERATURE_MIN,
    VPD_MAX,
    VPD_MIN,
)
from app.models.recommendation import Recommendation
from app.models.sensor import SensorMeasurement
from app.models.user import User
from app.schemas.recommendation import (
    RecommendationGenerateResult,
    RecommendationPublic,
    RecommendationStatusUpdate,
)
from app.services.greenhouse import get_owned_greenhouse
from app.services.savings import (
    TARIFF_TIMEZONE,
    _as_decimal,
    _as_utc,
    select_tariff,
    tariff_period_for_hour,
)

RECOMMENDATION_NOT_FOUND = "Recommendation not found"


@dataclass
class DraftRecommendation:
    rule_id: str
    block_id: UUID | None
    title: str
    description: str
    reason: str
    category: str
    priority: str
    estimated_savings: Decimal
    currency: str
    sensor_inputs: list[str]


def _now() -> datetime:
    return datetime.now(UTC)


def _is_fresh(recorded_at: datetime, now: datetime) -> bool:
    recorded = _as_utc(recorded_at)
    if recorded > now:
        return False
    return recorded >= now - timedelta(hours=MEASUREMENT_MAX_AGE_HOURS)


def _latest_fresh(
    measurements: list[SensorMeasurement],
    sensor_type: str,
    now: datetime,
    block_id: UUID | None = None,
) -> SensorMeasurement | None:
    candidates = [
        item
        for item in measurements
        if item.sensor_type == sensor_type
        and item.block_id == block_id
        and _is_fresh(item.recorded_at, now)
    ]
    if not candidates:
        return None
    return max(candidates, key=lambda item: _as_utc(item.recorded_at))


def _open_rule_exists(
    existing: list[Recommendation],
    rule_id: str,
    block_id: UUID | None,
) -> bool:
    for item in existing:
        if item.status not in OPEN_RECOMMENDATION_STATUSES:
            continue
        if item.block_id != block_id:
            continue
        if rule_id in (item.sensor_inputs or []):
            return True
    return False


def _load_measurements(db: Session, greenhouse_id: UUID) -> list[SensorMeasurement]:
    return list(
        db.scalars(
            select(SensorMeasurement).where(SensorMeasurement.greenhouse_id == greenhouse_id)
        ).all()
    )


def _load_recommendations(db: Session, greenhouse_id: UUID) -> list[Recommendation]:
    return list(
        db.scalars(
            select(Recommendation).where(Recommendation.greenhouse_id == greenhouse_id)
        ).all()
    )


def _energy_drafts(
    db: Session,
    user: User,
    greenhouse_id: UUID,
    measurements: list[SensorMeasurement],
    now: datetime,
) -> list[DraftRecommendation]:
    tariff = select_tariff(db, user, greenhouse_id)
    if tariff is None:
        return []

    peak_measurements = []
    for item in measurements:
        if item.sensor_type != "energy_kwh" or not _is_fresh(item.recorded_at, now):
            continue
        local_hour = _as_utc(item.recorded_at).astimezone(TARIFF_TIMEZONE).hour
        if tariff_period_for_hour(local_hour, tariff) == "peak":
            peak_measurements.append(item)

    if not peak_measurements:
        return []

    peak_total = sum((_as_decimal(item.value) for item in peak_measurements), Decimal("0"))
    if peak_total < ENERGY_PEAK_HIGH_KWH:
        return []

    peak_price = _as_decimal(tariff.peak_price)
    night_price = _as_decimal(tariff.night_price)
    savings = Decimal("0")
    if peak_price > night_price:
        savings = (peak_total * (peak_price - night_price)).quantize(Decimal("0.01"))

    return [
        DraftRecommendation(
            rule_id=RULE_ENERGY_PEAK_SHIFT,
            block_id=None,
            title="Pik saatlerdeki yüksek enerji tüketimini kaydırın",
            description=(
                "Pik tarife saatlerinde yüksek enerji tüketimi ölçüldü. "
                "Isıtma, sulama veya diğer esnek yükleri pik dışı saatlere kaydırmayı değerlendirin."
            ),
            reason=(
                f"Son {MEASUREMENT_MAX_AGE_HOURS} saatte pik dönemde toplam "
                f"{peak_total} kWh ölçüldü; eşik {ENERGY_PEAK_HIGH_KWH} kWh. "
                f"Tarife pik fiyatı {tariff.peak_price} {tariff.currency}."
            ),
            category="energy",
            priority="yüksek",
            estimated_savings=savings,
            currency=tariff.currency,
            sensor_inputs=[RULE_ENERGY_PEAK_SHIFT, "energy_kwh", "tariff"],
        )
    ]


def _irrigation_drafts(
    measurements: list[SensorMeasurement],
    now: datetime,
) -> list[DraftRecommendation]:
    drafts: list[DraftRecommendation] = []
    block_ids = {item.block_id for item in measurements if item.sensor_type == "soil_moisture"}
    for block_id in block_ids:
        latest = _latest_fresh(measurements, "soil_moisture", now, block_id)
        if latest is None:
            continue
        value = _as_decimal(latest.value)
        if value >= SOIL_MOISTURE_LOW:
            continue
        target = "sera genelinde" if block_id is None else "ilgili blokta"
        drafts.append(
            DraftRecommendation(
                rule_id=RULE_IRRIGATION_LOW_MOISTURE,
                block_id=block_id,
                title="Düşük toprak nemi için sulama ihtiyacını kontrol edin",
                description=(
                    f"{target.capitalize()} toprak nemi eşik değerinin altında. "
                    "Sulama programını ve saha koşullarını kontrol edin."
                ),
                reason=(
                    f"Güncel soil_moisture ölçümü {value}; eşik {SOIL_MOISTURE_LOW}. "
                    "Bu kural yalnızca taze ölçüme dayanır."
                ),
                category="irrigation",
                priority="orta",
                estimated_savings=Decimal("0"),
                currency="TRY",
                sensor_inputs=[RULE_IRRIGATION_LOW_MOISTURE, "soil_moisture"],
            )
        )
    return drafts


def _climate_draft(
    *,
    rule_id: str,
    sensor_type: str,
    value: Decimal,
    title: str,
    description: str,
    reason: str,
    priority: str,
) -> DraftRecommendation:
    return DraftRecommendation(
        rule_id=rule_id,
        block_id=None,
        title=title,
        description=description,
        reason=reason,
        category="climate",
        priority=priority,
        estimated_savings=Decimal("0"),
        currency="TRY",
        sensor_inputs=[rule_id, sensor_type],
    )


def _climate_drafts(
    measurements: list[SensorMeasurement],
    now: datetime,
) -> list[DraftRecommendation]:
    drafts: list[DraftRecommendation] = []

    temperature = _latest_fresh(measurements, "temperature", now)
    if temperature is not None:
        value = _as_decimal(temperature.value)
        if value < TEMPERATURE_MIN or value > TEMPERATURE_MAX:
            drafts.append(
                _climate_draft(
                    rule_id=RULE_CLIMATE_TEMPERATURE,
                    sensor_type="temperature",
                    value=value,
                    title="Sera sıcaklığını kontrol edin",
                    description=(
                        "Sıcaklık beklenen aralığın dışında. "
                        "Isıtma, havalandırma ve set noktalarını kontrol edin."
                    ),
                    reason=(
                        f"Güncel temperature ölçümü {value}; beklenen aralık "
                        f"{TEMPERATURE_MIN}-{TEMPERATURE_MAX}."
                    ),
                    priority="yüksek" if value < TEMPERATURE_MIN - 2 or value > TEMPERATURE_MAX + 2 else "orta",
                )
            )

    humidity = _latest_fresh(measurements, "humidity", now)
    if humidity is not None:
        value = _as_decimal(humidity.value)
        if value < HUMIDITY_MIN or value > HUMIDITY_MAX:
            drafts.append(
                _climate_draft(
                    rule_id=RULE_CLIMATE_HUMIDITY,
                    sensor_type="humidity",
                    value=value,
                    title="Sera nemini kontrol edin",
                    description=(
                        "Bağıl nem beklenen aralığın dışında. "
                        "Havalandırma ve nemlendirme ayarlarını kontrol edin."
                    ),
                    reason=(
                        f"Güncel humidity ölçümü {value}; beklenen aralık "
                        f"{HUMIDITY_MIN}-{HUMIDITY_MAX}."
                    ),
                    priority="orta",
                )
            )

    vpd = _latest_fresh(measurements, "vpd", now)
    if vpd is not None:
        value = _as_decimal(vpd.value)
        if value < VPD_MIN or value > VPD_MAX:
            drafts.append(
                _climate_draft(
                    rule_id=RULE_CLIMATE_VPD,
                    sensor_type="vpd",
                    value=value,
                    title="VPD değerini kontrol edin",
                    description=(
                        "VPD beklenen aralığın dışında. "
                        "Sıcaklık ve nem dengesini birlikte kontrol edin."
                    ),
                    reason=(
                        f"Güncel vpd ölçümü {value}; beklenen aralık {VPD_MIN}-{VPD_MAX}."
                    ),
                    priority="orta",
                )
            )

    co2 = _latest_fresh(measurements, "co2", now)
    if co2 is not None:
        value = _as_decimal(co2.value)
        if value < CO2_MIN or value > CO2_MAX:
            drafts.append(
                _climate_draft(
                    rule_id=RULE_CO2_INSPECT,
                    sensor_type="co2",
                    value=value,
                    title="CO₂ seviyesini inceleyin",
                    description=(
                        "CO₂ ölçümü beklenen aralığın dışında. "
                        "Sensör kalibrasyonu, havalandırma ve dozaj ayarlarını kontrol edin. "
                        "Bu kural kesin bir fizyolojik sonuç üretmez."
                    ),
                    reason=(
                        f"Güncel co2 ölçümü {value}; izleme aralığı {CO2_MIN}-{CO2_MAX}."
                    ),
                    priority="orta",
                )
            )

    return drafts


def generate_recommendations(
    db: Session,
    user: User,
    greenhouse_id: UUID,
) -> RecommendationGenerateResult:
    greenhouse = get_owned_greenhouse(db, greenhouse_id, user.id)
    now = _now()
    measurements = _load_measurements(db, greenhouse.id)
    existing = _load_recommendations(db, greenhouse.id)

    drafts = [
        *_energy_drafts(db, user, greenhouse.id, measurements, now),
        *_irrigation_drafts(measurements, now),
        *_climate_drafts(measurements, now),
    ]

    created: list[Recommendation] = []
    existing_count = 0
    valid_until = now + timedelta(hours=MEASUREMENT_MAX_AGE_HOURS)

    for draft in drafts:
        if _open_rule_exists(existing + created, draft.rule_id, draft.block_id):
            existing_count += 1
            continue
        recommendation = Recommendation(
            greenhouse_id=greenhouse.id,
            block_id=draft.block_id,
            title=draft.title,
            description=draft.description,
            reason=draft.reason,
            category=draft.category,
            priority=draft.priority,
            status="pending",
            estimated_savings=draft.estimated_savings,
            currency=draft.currency,
            valid_until=valid_until,
            sensor_inputs=draft.sensor_inputs,
        )
        db.add(recommendation)
        created.append(recommendation)

    db.commit()
    for item in created:
        db.refresh(item)

    return RecommendationGenerateResult(
        greenhouse_id=greenhouse.id,
        created_count=len(created),
        existing_count=existing_count,
        recommendations=[RecommendationPublic.model_validate(item) for item in created],
    )


def list_recommendations(
    db: Session,
    user: User,
    greenhouse_id: UUID,
    status_filter: str | None = None,
    category: str | None = None,
    priority: str | None = None,
) -> list[RecommendationPublic]:
    greenhouse = get_owned_greenhouse(db, greenhouse_id, user.id)
    query = select(Recommendation).where(Recommendation.greenhouse_id == greenhouse.id)
    if status_filter is not None:
        query = query.where(Recommendation.status == status_filter)
    if category is not None:
        query = query.where(Recommendation.category == category)
    if priority is not None:
        query = query.where(Recommendation.priority == priority)
    items = db.scalars(query.order_by(Recommendation.created_at.desc())).all()
    return [RecommendationPublic.model_validate(item) for item in items]


def get_owned_recommendation(
    db: Session,
    user: User,
    greenhouse_id: UUID,
    recommendation_id: UUID,
) -> Recommendation:
    greenhouse = get_owned_greenhouse(db, greenhouse_id, user.id)
    recommendation = db.scalar(
        select(Recommendation).where(
            Recommendation.id == recommendation_id,
            Recommendation.greenhouse_id == greenhouse.id,
        )
    )
    if recommendation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=RECOMMENDATION_NOT_FOUND,
        )
    return recommendation


def get_recommendation(
    db: Session,
    user: User,
    greenhouse_id: UUID,
    recommendation_id: UUID,
) -> RecommendationPublic:
    recommendation = get_owned_recommendation(db, user, greenhouse_id, recommendation_id)
    return RecommendationPublic.model_validate(recommendation)


def update_recommendation_status(
    db: Session,
    user: User,
    greenhouse_id: UUID,
    recommendation_id: UUID,
    payload: RecommendationStatusUpdate,
) -> RecommendationPublic:
    recommendation = get_owned_recommendation(db, user, greenhouse_id, recommendation_id)
    allowed = ALLOWED_STATUS_TRANSITIONS.get(recommendation.status, ())
    if payload.status not in allowed:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Invalid recommendation status transition",
        )
    recommendation.status = payload.status
    db.commit()
    db.refresh(recommendation)
    return RecommendationPublic.model_validate(recommendation)
