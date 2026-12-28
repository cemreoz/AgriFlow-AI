import csv
import io
from datetime import UTC, datetime
from decimal import Decimal, InvalidOperation
from uuid import UUID

from fastapi import HTTPException, status
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.models.greenhouse import Greenhouse, GreenhouseBlock
from app.models.sensor import SENSOR_TYPES, SensorMeasurement
from app.models.user import User
from app.schemas.measurement import (
    CsvImportResult,
    CsvRowError,
    MeasurementCreate,
    MeasurementPublic,
)
from app.services.greenhouse import get_owned_block, get_owned_greenhouse

REQUIRED_CSV_COLUMNS = ("sensor_type", "value", "unit", "recorded_at")
OPTIONAL_CSV_COLUMNS = ("block_id",)
ALLOWED_CSV_COLUMNS = REQUIRED_CSV_COLUMNS + OPTIONAL_CSV_COLUMNS
MAX_CSV_BYTES = 5 * 1024 * 1024


def _normalize_datetime(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=UTC)
    return value.astimezone(UTC)


def _parse_recorded_at(raw: str) -> datetime:
    text = raw.strip()
    if not text:
        raise ValueError("recorded_at is required")
    if text.endswith("Z"):
        text = text[:-1] + "+00:00"
    try:
        parsed = datetime.fromisoformat(text)
    except ValueError as exc:
        raise ValueError("recorded_at must be ISO 8601") from exc
    return _normalize_datetime(parsed)


def _parse_decimal(raw: str) -> Decimal:
    text = raw.strip()
    if not text:
        raise ValueError("value is required")
    try:
        value = Decimal(text)
    except (InvalidOperation, ValueError) as exc:
        raise ValueError("value must be numeric") from exc
    if not value.is_finite():
        raise ValueError("value must be numeric")
    return value


def _measurement_public(measurement: SensorMeasurement) -> MeasurementPublic:
    return MeasurementPublic.model_validate(measurement)


def create_measurement(
    db: Session,
    user: User,
    greenhouse_id: UUID,
    payload: MeasurementCreate,
) -> MeasurementPublic:
    greenhouse = get_owned_greenhouse(db, greenhouse_id, user.id)
    block_id = None
    if payload.block_id is not None:
        block = get_owned_block(db, greenhouse.id, payload.block_id, user.id)
        block_id = block.id

    measurement = SensorMeasurement(
        greenhouse_id=greenhouse.id,
        block_id=block_id,
        sensor_type=payload.sensor_type,
        value=payload.value,
        unit=payload.unit,
        recorded_at=_normalize_datetime(payload.recorded_at),
        source="manual",
    )
    db.add(measurement)
    try:
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not save measurement",
        ) from None
    db.refresh(measurement)
    return _measurement_public(measurement)


def list_measurements(
    db: Session,
    user: User,
    greenhouse_id: UUID,
    sensor_type: str | None = None,
    block_id: UUID | None = None,
    start_date: datetime | None = None,
    end_date: datetime | None = None,
    limit: int = 100,
) -> list[MeasurementPublic]:
    greenhouse = get_owned_greenhouse(db, greenhouse_id, user.id)

    if sensor_type is not None and sensor_type not in SENSOR_TYPES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Invalid sensor_type",
        )

    if start_date is not None and end_date is not None and start_date > end_date:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="start_date must be before or equal to end_date",
        )

    if block_id is not None:
        get_owned_block(db, greenhouse.id, block_id, user.id)

    query = (
        select(SensorMeasurement)
        .join(Greenhouse, Greenhouse.id == SensorMeasurement.greenhouse_id)
        .where(
            SensorMeasurement.greenhouse_id == greenhouse.id,
            Greenhouse.user_id == user.id,
        )
    )
    if sensor_type is not None:
        query = query.where(SensorMeasurement.sensor_type == sensor_type)
    if block_id is not None:
        query = query.where(SensorMeasurement.block_id == block_id)
    if start_date is not None:
        query = query.where(SensorMeasurement.recorded_at >= _normalize_datetime(start_date))
    if end_date is not None:
        query = query.where(SensorMeasurement.recorded_at <= _normalize_datetime(end_date))

    measurements = db.scalars(
        query.order_by(SensorMeasurement.recorded_at.asc(), SensorMeasurement.id.asc()).limit(limit)
    ).all()
    return [_measurement_public(item) for item in measurements]


def _decode_csv(content: bytes) -> str:
    try:
        return content.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="CSV must be UTF-8 encoded",
        ) from exc


def _validate_csv_headers(fieldnames: list[str] | None) -> list[str]:
    if not fieldnames:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="CSV header is missing",
        )

    headers = [name.strip() for name in fieldnames if name is not None]
    if not headers or all(header == "" for header in headers):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="CSV header is missing",
        )

    missing = [column for column in REQUIRED_CSV_COLUMNS if column not in headers]
    unknown = [column for column in headers if column not in ALLOWED_CSV_COLUMNS]
    if missing or unknown:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="CSV header is invalid",
        )
    return headers


def _owned_block_ids(db: Session, greenhouse_id: UUID, user_id: UUID) -> set[UUID]:
    block_ids = db.scalars(
        select(GreenhouseBlock.id)
        .join(Greenhouse, Greenhouse.id == GreenhouseBlock.greenhouse_id)
        .where(
            GreenhouseBlock.greenhouse_id == greenhouse_id,
            Greenhouse.user_id == user_id,
        )
    ).all()
    return set(block_ids)


def _parse_csv_row(
    row: dict[str, str | None],
    owned_block_ids: set[UUID],
) -> MeasurementCreate:
    sensor_type = (row.get("sensor_type") or "").strip()
    value_raw = (row.get("value") or "").strip()
    unit = (row.get("unit") or "").strip()
    recorded_at_raw = (row.get("recorded_at") or "").strip()
    block_raw = (row.get("block_id") or "").strip()

    if not sensor_type:
        raise ValueError("sensor_type is required")
    if sensor_type not in SENSOR_TYPES:
        raise ValueError("sensor_type is invalid")
    if not unit:
        raise ValueError("unit is required")

    block_id = None
    if block_raw:
        try:
            block_id = UUID(block_raw)
        except ValueError as exc:
            raise ValueError("block_id is invalid") from exc
        if block_id not in owned_block_ids:
            raise ValueError("block_id does not belong to this greenhouse")

    return MeasurementCreate(
        sensor_type=sensor_type,  # type: ignore[arg-type]
        value=_parse_decimal(value_raw),
        unit=unit,
        recorded_at=_parse_recorded_at(recorded_at_raw),
        block_id=block_id,
    )


def import_measurements_csv(
    db: Session,
    user: User,
    greenhouse_id: UUID,
    content: bytes,
) -> CsvImportResult:
    greenhouse = get_owned_greenhouse(db, greenhouse_id, user.id)
    if not content or not content.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="CSV file is empty",
        )

    text = _decode_csv(content)
    if not text.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="CSV file is empty",
        )

    reader = csv.DictReader(io.StringIO(text))
    _validate_csv_headers(reader.fieldnames)

    owned_block_ids = _owned_block_ids(db, greenhouse.id, user.id)
    valid_rows: list[MeasurementCreate] = []
    errors: list[CsvRowError] = []
    data_row_count = 0

    for index, row in enumerate(reader, start=2):
        if row is None or all((value or "").strip() == "" for value in row.values()):
            continue
        data_row_count += 1
        try:
            valid_rows.append(_parse_csv_row(row, owned_block_ids))
        except (ValueError, ValidationError) as exc:
            detail = str(exc)
            if isinstance(exc, ValidationError):
                detail = exc.errors()[0]["msg"]
            errors.append(CsvRowError(row=index, detail=detail))

    if data_row_count == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="CSV file is empty",
        )

    for payload in valid_rows:
        db.add(
            SensorMeasurement(
                greenhouse_id=greenhouse.id,
                block_id=payload.block_id,
                sensor_type=payload.sensor_type,
                value=payload.value,
                unit=payload.unit,
                recorded_at=_normalize_datetime(payload.recorded_at),
                source="csv",
            )
        )

    try:
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not import measurements",
        ) from None

    return CsvImportResult(
        imported=len(valid_rows),
        failed=len(errors),
        errors=errors,
    )
