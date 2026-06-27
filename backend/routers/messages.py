from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import User, ConversationMember, Message
from auth_deps import get_current_user
from schemas import SendMessageRequest, ReactMessageRequest, MessageResponse
from ws_manager import ws_manager

router = APIRouter(prefix="/api", tags=["messages"])


@router.get("/conversations/{conversation_id}/messages")
def get_messages(conversation_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    membership = db.query(ConversationMember).filter_by(conversation_id=conversation_id, user_id=user.id).first()
    if not membership:
        raise HTTPException(404, "Conversation not found")

    messages = db.query(Message).filter_by(conversation_id=conversation_id).order_by(Message.created_at.asc()).all()
    result = []
    for m in messages:
        sender = db.query(User).filter_by(id=m.sender_id).first()
        reply_to_content = None
        reply_to_sender_name = None
        if m.reply_to_id:
            reply_msg = db.query(Message).filter_by(id=m.reply_to_id).first()
            if reply_msg:
                reply_to_content = reply_msg.content[:100]
                reply_sender = db.query(User).filter_by(id=reply_msg.sender_id).first()
                if reply_sender:
                    reply_to_sender_name = reply_sender.display_name

        result.append(MessageResponse(
            id=m.id,
            conversation_id=m.conversation_id,
            sender_id=m.sender_id,
            sender_name=sender.display_name if sender else "Unknown",
            sender_color=sender.avatar_color if sender else "#999",
            content=m.content,
            message_type=m.message_type,
            reply_to_id=m.reply_to_id,
            reply_to_content=reply_to_content,
            reply_to_sender_name=reply_to_sender_name,
            status=m.status,
            reaction=m.reaction,
            created_at=m.created_at.isoformat(),
        ).model_dump())
    return result


@router.post("/conversations/{conversation_id}/messages")
def send_message(conversation_id: str, req: SendMessageRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    membership = db.query(ConversationMember).filter_by(conversation_id=conversation_id, user_id=user.id).first()
    if not membership:
        raise HTTPException(404, "Conversation not found")

    msg = Message(
        conversation_id=conversation_id,
        sender_id=user.id,
        content=req.content,
        reply_to_id=req.reply_to_id,
        status="sent",
    )
    db.add(msg)
    db.flush()

    members = db.query(ConversationMember).filter_by(conversation_id=conversation_id).all()
    member_ids = []
    for m in members:
        member_ids.append(m.user_id)
        if m.user_id != user.id:
            m.unread_count = (m.unread_count or 0) + 1

    db.commit()
    db.refresh(msg)

    sender = db.query(User).filter_by(id=user.id).first()
    reply_to_content = None
    reply_to_sender_name = None
    if req.reply_to_id:
        reply_msg = db.query(Message).filter_by(id=req.reply_to_id).first()
        if reply_msg:
            reply_to_content = reply_msg.content[:100]
            reply_sender = db.query(User).filter_by(id=reply_msg.sender_id).first()
            if reply_sender:
                reply_to_sender_name = reply_sender.display_name

    msg_data = MessageResponse(
        id=msg.id,
        conversation_id=msg.conversation_id,
        sender_id=msg.sender_id,
        sender_name=sender.display_name if sender else "Unknown",
        sender_color=sender.avatar_color if sender else "#999",
        content=msg.content,
        message_type=msg.message_type,
        reply_to_id=msg.reply_to_id,
        reply_to_content=reply_to_content,
        reply_to_sender_name=reply_to_sender_name,
        status=msg.status,
        reaction=msg.reaction,
        created_at=msg.created_at.isoformat(),
    ).model_dump()

    import asyncio
    asyncio.create_task(ws_manager.broadcast_to_conversation(
        member_ids,
        {"type": "new_message", "message": msg_data, "conversation_id": conversation_id},
        exclude_user=user.id
    ))

    asyncio.create_task(ws_manager.send_to_user(
        user.id,
        {"type": "message_delivered", "message_id": msg.id, "conversation_id": conversation_id}
    ))

    return msg_data


@router.post("/conversations/{conversation_id}/read")
def mark_read(conversation_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    membership = db.query(ConversationMember).filter_by(conversation_id=conversation_id, user_id=user.id).first()
    if not membership:
        raise HTTPException(404, "Conversation not found")

    membership.unread_count = 0
    membership.last_read_at = db.func.now()

    unread_msgs = db.query(Message).filter(
        Message.conversation_id == conversation_id,
        Message.sender_id != user.id,
        Message.status != "read",
    ).all()

    sender_ids = set()
    for m in unread_msgs:
        m.status = "read"
        sender_ids.add(m.sender_id)

    db.commit()

    import asyncio
    for sid in sender_ids:
        asyncio.create_task(ws_manager.send_to_user(
            sid,
            {"type": "message_read", "conversation_id": conversation_id, "reader_id": user.id}
        ))

    return {"message": "Messages marked as read"}


@router.post("/messages/{message_id}/react")
def react_message(message_id: str, req: ReactMessageRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    msg = db.query(Message).filter_by(id=message_id).first()
    if not msg:
        raise HTTPException(404, "Message not found")

    msg.reaction = req.reaction
    db.commit()

    membership = db.query(ConversationMember).filter_by(conversation_id=msg.conversation_id).all()
    member_ids = [m.user_id for m in membership]

    import asyncio
    asyncio.create_task(ws_manager.broadcast_to_conversation(
        member_ids,
        {"type": "message_reaction", "message_id": message_id, "reaction": req.reaction, "user_id": user.id}
    ))

    return {"message": "Reaction updated"}