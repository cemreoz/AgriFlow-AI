from uuid import UUID

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.greenhouse import (
    BlockCreate,
    BlockPublic,
    BlockUpdate,
    GreenhouseCreate,
    GreenhousePublic,
    GreenhouseUpdate,
)
from app.services.greenhouse import (
    create_block,
    create_greenhouse,
    delete_block,
    delete_greenhouse,
    get_greenhouse,
    list_blocks,
    list_greenhouses,
    update_block,
    update_greenhouse,
)

router = APIRouter(prefix="/greenhouses", tags=["greenhouses"])


@router.post("", response_model=GreenhousePublic, status_code=status.HTTP_201_CREATED)
def create_greenhouse_endpoint(
    payload: GreenhouseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> GreenhousePublic:
    return create_greenhouse(db, current_user, payload)


@router.get("", response_model=list[GreenhousePublic])
def list_greenhouses_endpoint(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[GreenhousePublic]:
    return list_greenhouses(db, current_user)


@router.get("/{greenhouse_id}", response_model=GreenhousePublic)
def get_greenhouse_endpoint(
    greenhouse_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> GreenhousePublic:
    return get_greenhouse(db, current_user, greenhouse_id)


@router.patch("/{greenhouse_id}", response_model=GreenhousePublic)
def update_greenhouse_endpoint(
    greenhouse_id: UUID,
    payload: GreenhouseUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> GreenhousePublic:
    return update_greenhouse(db, current_user, greenhouse_id, payload)


@router.delete("/{greenhouse_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_greenhouse_endpoint(
    greenhouse_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    delete_greenhouse(db, current_user, greenhouse_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/{greenhouse_id}/blocks",
    response_model=BlockPublic,
    status_code=status.HTTP_201_CREATED,
)
def create_block_endpoint(
    greenhouse_id: UUID,
    payload: BlockCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> BlockPublic:
    return create_block(db, current_user, greenhouse_id, payload)


@router.get("/{greenhouse_id}/blocks", response_model=list[BlockPublic])
def list_blocks_endpoint(
    greenhouse_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[BlockPublic]:
    return list_blocks(db, current_user, greenhouse_id)


@router.patch("/{greenhouse_id}/blocks/{block_id}", response_model=BlockPublic)
def update_block_endpoint(
    greenhouse_id: UUID,
    block_id: UUID,
    payload: BlockUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> BlockPublic:
    return update_block(db, current_user, greenhouse_id, block_id, payload)


@router.delete(
    "/{greenhouse_id}/blocks/{block_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_block_endpoint(
    greenhouse_id: UUID,
    block_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    delete_block(db, current_user, greenhouse_id, block_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
