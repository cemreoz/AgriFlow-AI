from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.assistant import (
    ConversationCreate,
    ConversationPublic,
    MessageCreate,
    MessagePublic,
    SendMessageResult,
)
from app.services.assistant import (
    create_conversation,
    list_conversations,
    list_messages,
    send_message,
)

greenhouse_router = APIRouter(prefix="/greenhouses", tags=["assistant"])
conversation_router = APIRouter(prefix="/assistant", tags=["assistant"])


@greenhouse_router.post(
    "/{greenhouse_id}/assistant/conversations",
    response_model=ConversationPublic,
    status_code=201,
)
def create_conversation_endpoint(
    greenhouse_id: UUID,
    payload: ConversationCreate | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ConversationPublic:
    body = payload or ConversationCreate()
    return create_conversation(db, current_user, greenhouse_id, body)


@greenhouse_router.get(
    "/{greenhouse_id}/assistant/conversations",
    response_model=list[ConversationPublic],
)
def list_conversations_endpoint(
    greenhouse_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[ConversationPublic]:
    return list_conversations(db, current_user, greenhouse_id)


@conversation_router.get(
    "/conversations/{conversation_id}/messages",
    response_model=list[MessagePublic],
)
def list_messages_endpoint(
    conversation_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[MessagePublic]:
    return list_messages(db, current_user, conversation_id)


@conversation_router.post(
    "/conversations/{conversation_id}/messages",
    response_model=SendMessageResult,
)
def send_message_endpoint(
    conversation_id: UUID,
    payload: MessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> SendMessageResult:
    return send_message(db, current_user, conversation_id, payload.content)