from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.measurement import (
    DEFAULT_MEASUREMENT_LIMIT,
    MAX_MEASUREMENT_LIMIT,
    CsvImportResult,
    MeasurementCreate,
    MeasurementPublic,
)
from app.services.measurement import (
    MAX_CSV_BYTES,
    create_measurement,
    import_measurements_csv,
    list_measurements,
)

router = APIRouter(prefix="/greenhouses", tags=["measurements"])

ALLOWED_CSV_CONTENT_TYPES = {
    "text/csv",
    "application/csv",
    "application/vnd.ms-excel",
    "text/plain",
    "application/octet-stream",
}


async def _read_csv_upload(file: UploadFile) -> bytes:
    filename = (file.filename or "").strip().lower()
    content_type = (file.content_type or "").split(";")[0].strip().lower()

    if not filename.endswith(".csv"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only CSV files are allowed",
        )
    if content_type and content_type not in ALLOWED_CSV_CONTENT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only CSV files are allowed",
        )

    content = await file.read(MAX_CSV_BYTES + 1)
    if len(content) > MAX_CSV_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail="CSV file exceeds 5 MB limit",
        )
    return content


@router.get("/{greenhouse_id}/measurements", response_model=list[MeasurementPublic])
def list_measurements_endpoint(
    greenhouse_id: UUID,
    sensor_type: str | None = Query(default=None),
    block_id: UUID | None = Query(default=None),
    start_date: datetime | None = Query(default=None),
    end_date: datetime | None = Query(default=None),
    limit: int = Query(default=DEFAULT_MEASUREMENT_LIMIT, ge=1, le=MAX_MEASUREMENT_LIMIT),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[MeasurementPublic]:
    return list_measurements(
        db,
        current_user,
        greenhouse_id,
        sensor_type=sensor_type,
        block_id=block_id,
        start_date=start_date,
        end_date=end_date,
        limit=limit,
    )


@router.post(
    "/{greenhouse_id}/measurements",
    response_model=MeasurementPublic,
    status_code=status.HTTP_201_CREATED,
)
def create_measurement_endpoint(
    greenhouse_id: UUID,
    payload: MeasurementCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> MeasurementPublic:
    return create_measurement(db, current_user, greenhouse_id, payload)


@router.post(
    "/{greenhouse_id}/measurements/import-csv",
    response_model=CsvImportResult,
)
async def import_measurements_csv_endpoint(
    greenhouse_id: UUID,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> CsvImportResult:
    content = await _read_csv_upload(file)
    return import_measurements_csv(db, current_user, greenhouse_id, content)
