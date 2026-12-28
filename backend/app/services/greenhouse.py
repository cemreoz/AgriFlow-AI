from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.models.greenhouse import Greenhouse, GreenhouseBlock
from app.models.user import User
from app.schemas.greenhouse import (
    BlockCreate,
    BlockPublic,
    BlockUpdate,
    GreenhouseCreate,
    GreenhousePublic,
    GreenhouseUpdate,
)

GREENHOUSE_NOT_FOUND = "Greenhouse not found"
BLOCK_NOT_FOUND = "Block not found"


def _greenhouse_not_found() -> HTTPException:
    return HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=GREENHOUSE_NOT_FOUND)


def _block_not_found() -> HTTPException:
    return HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=BLOCK_NOT_FOUND)


def get_owned_greenhouse(db: Session, greenhouse_id: UUID, user_id: UUID) -> Greenhouse:
    greenhouse = db.scalar(
        select(Greenhouse).where(
            Greenhouse.id == greenhouse_id,
            Greenhouse.user_id == user_id,
        )
    )
    if greenhouse is None:
        raise _greenhouse_not_found()
    return greenhouse


def get_owned_block(
    db: Session,
    greenhouse_id: UUID,
    block_id: UUID,
    user_id: UUID,
) -> GreenhouseBlock:
    block = db.scalar(
        select(GreenhouseBlock)
        .join(Greenhouse, Greenhouse.id == GreenhouseBlock.greenhouse_id)
        .where(
            GreenhouseBlock.id == block_id,
            GreenhouseBlock.greenhouse_id == greenhouse_id,
            Greenhouse.user_id == user_id,
        )
    )
    if block is None:
        raise _block_not_found()
    return block


def create_greenhouse(db: Session, user: User, payload: GreenhouseCreate) -> GreenhousePublic:
    greenhouse = Greenhouse(
        user_id=user.id,
        name=payload.name,
        location=payload.location,
        area=payload.area,
        crop_type=payload.crop_type,
        growth_stage=payload.growth_stage,
        status=payload.status,
    )
    db.add(greenhouse)
    db.commit()
    db.refresh(greenhouse)
    return GreenhousePublic.model_validate(greenhouse)


def list_greenhouses(db: Session, user: User) -> list[GreenhousePublic]:
    greenhouses = db.scalars(
        select(Greenhouse)
        .where(Greenhouse.user_id == user.id)
        .order_by(Greenhouse.created_at.asc())
    ).all()
    return [GreenhousePublic.model_validate(item) for item in greenhouses]


def get_greenhouse(db: Session, user: User, greenhouse_id: UUID) -> GreenhousePublic:
    greenhouse = get_owned_greenhouse(db, greenhouse_id, user.id)
    return GreenhousePublic.model_validate(greenhouse)


def update_greenhouse(
    db: Session,
    user: User,
    greenhouse_id: UUID,
    payload: GreenhouseUpdate,
) -> GreenhousePublic:
    greenhouse = get_owned_greenhouse(db, greenhouse_id, user.id)
    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        setattr(greenhouse, field, value)
    db.commit()
    db.refresh(greenhouse)
    return GreenhousePublic.model_validate(greenhouse)


def delete_greenhouse(db: Session, user: User, greenhouse_id: UUID) -> None:
    greenhouse = get_owned_greenhouse(db, greenhouse_id, user.id)
    db.execute(
        delete(Greenhouse).where(
            Greenhouse.id == greenhouse.id,
            Greenhouse.user_id == user.id,
        )
    )
    db.commit()


def create_block(
    db: Session,
    user: User,
    greenhouse_id: UUID,
    payload: BlockCreate,
) -> BlockPublic:
    greenhouse = get_owned_greenhouse(db, greenhouse_id, user.id)
    block = GreenhouseBlock(
        greenhouse_id=greenhouse.id,
        name=payload.name,
        area=payload.area,
        crop_type=payload.crop_type,
        status=payload.status,
        last_irrigation_at=payload.last_irrigation_at,
    )
    db.add(block)
    db.commit()
    db.refresh(block)
    return BlockPublic.model_validate(block)


def list_blocks(db: Session, user: User, greenhouse_id: UUID) -> list[BlockPublic]:
    get_owned_greenhouse(db, greenhouse_id, user.id)
    blocks = db.scalars(
        select(GreenhouseBlock)
        .join(Greenhouse, Greenhouse.id == GreenhouseBlock.greenhouse_id)
        .where(
            GreenhouseBlock.greenhouse_id == greenhouse_id,
            Greenhouse.user_id == user.id,
        )
        .order_by(GreenhouseBlock.created_at.asc())
    ).all()
    return [BlockPublic.model_validate(item) for item in blocks]


def update_block(
    db: Session,
    user: User,
    greenhouse_id: UUID,
    block_id: UUID,
    payload: BlockUpdate,
) -> BlockPublic:
    block = get_owned_block(db, greenhouse_id, block_id, user.id)
    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        setattr(block, field, value)
    db.commit()
    db.refresh(block)
    return BlockPublic.model_validate(block)


def delete_block(
    db: Session,
    user: User,
    greenhouse_id: UUID,
    block_id: UUID,
) -> None:
    block = get_owned_block(db, greenhouse_id, block_id, user.id)
    db.execute(delete(GreenhouseBlock).where(GreenhouseBlock.id == block.id))
    db.commit()
