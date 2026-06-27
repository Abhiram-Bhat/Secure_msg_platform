from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from database import get_db
from models import User, Conversation, ConversationMember, Message
from auth_deps import get_current_user
from schemas import CreateGroupRequest, UpdateGroupRequest, AddMemberRequest, ConversationResponse, ConversationDetailResponse, UserResponse

router = APIRouter(prefix="/api/conversations", tags=["conversations"])


@router.get("")
def list_conversations(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    memberships = db.query(ConversationMember).filter_by(user_id=user.id).all()
    if not memberships:
        return []

    conv_ids = [m.conversation_id for m in memberships]
    unread_map = {m.conversation_id: m.unread_count for m in memberships}

    convs = db.query(Conversation).filter(Conversation.id.in_(conv_ids)).all()
    conv_map = {c.id: c for c in convs}

    all_members = db.query(ConversationMember).filter(
        ConversationMember.conversation_id.in_(conv_ids)
    ).all()

    member_counts = {}
    for m in all_members:
        member_counts[m.conversation_id] = member_counts.get(m.conversation_id, 0) + 1

    other_user_ids = set()
    for m in all_members:
        if m.user_id != user.id:
            other_user_ids.add(m.user_id)

    users = db.query(User).filter(User.id.in_(other_user_ids)).all()
    user_map = {u.id: u for u in users}

    last_msg_subq = db.query(
        Message.conversation_id,
        func.max(Message.id).label('msg_id')
    ).filter(
        Message.conversation_id.in_(conv_ids)
    ).group_by(Message.conversation_id).all()

    last_msg_map = {}
    if last_msg_subq:
        msg_ids = [m.msg_id for m in last_msg_subq if m.msg_id]
        if msg_ids:
            msgs = db.query(Message).filter(Message.id.in_(msg_ids)).all()
            last_msg_map = {m.conversation_id: m for m in msgs}

    result = []
    for conv_id in conv_ids:
        conv = conv_map.get(conv_id)
        if not conv:
            continue
        last_msg = last_msg_map.get(conv_id)

        if conv.type == "direct":
            other_member = next((m for m in all_members if m.conversation_id == conv_id and m.user_id != user.id), None)
            other_user = user_map.get(other_member.user_id) if other_member else None
            display_name = other_user.display_name if other_user else "Unknown"
            avatar_color = other_user.avatar_color if other_user else "#999"
            online = other_user.online if other_user else False
        else:
            display_name = conv.name or "Group"
            avatar_color = conv.avatar_color or "#3B82F6"
            online = None

        result.append(ConversationResponse(
            id=conv.id,
            type=conv.type,
            display_name=display_name,
            avatar_color=avatar_color,
            online=online,
            last_message=last_msg.content[:60] if last_msg else None,
            last_message_sender_id=last_msg.sender_id if last_msg else None,
            last_message_at=last_msg.created_at.isoformat() if last_msg else None,
            unread_count=unread_map.get(conv.id, 0),
            member_count=member_counts.get(conv.id, 0),
        ).model_dump())

    result.sort(key=lambda x: x["last_message_at"] or "0000", reverse=True)
    return result


@router.post("/direct")
def create_direct(other_user_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    other_user = db.query(User).filter_by(id=other_user_id).first()
    if not other_user:
        raise HTTPException(404, "User not found")
    if other_user.id == user.id:
        raise HTTPException(400, "Cannot create conversation with yourself")

    existing_member = db.query(ConversationMember).filter_by(user_id=user.id).subquery()
    existing_conv_member = db.query(ConversationMember).filter(
        ConversationMember.conversation_id.in_(db.query(existing_member.c.conversation_id)),
        ConversationMember.user_id == other_user_id,
    ).first()

    if existing_conv_member:
        conv = db.query(Conversation).filter_by(id=existing_conv_member.conversation_id, type="direct").first()
        if conv:
            return {"id": conv.id}

    conv = Conversation(type="direct")
    db.add(conv)
    db.flush()
    db.add(ConversationMember(conversation_id=conv.id, user_id=user.id))
    db.add(ConversationMember(conversation_id=conv.id, user_id=other_user_id))
    db.commit()
    return {"id": conv.id}


@router.post("/group")
def create_group(req: CreateGroupRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if user.id not in req.member_ids:
        req.member_ids.append(user.id)

    conv = Conversation(type="group", name=req.name, avatar_color=req.avatar_color or "#3B82F6", created_by=user.id)
    db.add(conv)
    db.flush()
    for uid in req.member_ids:
        u = db.query(User).filter_by(id=uid).first()
        if not u:
            raise HTTPException(404, f"User {uid} not found")
        role = "admin" if uid == user.id else "member"
        db.add(ConversationMember(conversation_id=conv.id, user_id=uid, role=role))
    db.commit()
    return {"id": conv.id}


@router.get("/{conversation_id}")
def get_conversation(conversation_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    membership = db.query(ConversationMember).filter_by(conversation_id=conversation_id, user_id=user.id).first()
    if not membership:
        raise HTTPException(404, "Conversation not found")
    conv = db.query(Conversation).filter_by(id=conversation_id).first()
    members = db.query(ConversationMember).filter_by(conversation_id=conversation_id).all()
    member_users = []
    for m in members:
        u = db.query(User).filter_by(id=m.user_id).first()
        if u:
            member_users.append(UserResponse(
                id=u.id, phone_number=u.phone_number, username=u.username,
                display_name=u.display_name, avatar_color=u.avatar_color,
                about=u.about, online=u.online, last_seen=u.last_seen.isoformat(),
            ).model_dump())
    return ConversationDetailResponse(
        id=conv.id, type=conv.type, name=conv.name, avatar_color=conv.avatar_color,
        created_by=conv.created_by, members=member_users,
    ).model_dump()


@router.put("/{conversation_id}")
def update_group(conversation_id: str, req: UpdateGroupRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    membership = db.query(ConversationMember).filter_by(conversation_id=conversation_id, user_id=user.id).first()
    if not membership or membership.role != "admin":
        raise HTTPException(403, "Only admins can update group info")
    conv = db.query(Conversation).filter_by(id=conversation_id).first()
    if req.name:
        conv.name = req.name
    if req.avatar_color:
        conv.avatar_color = req.avatar_color
    db.commit()
    return {"message": "Group updated"}


@router.post("/{conversation_id}/members")
def add_member(conversation_id: str, req: AddMemberRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    membership = db.query(ConversationMember).filter_by(conversation_id=conversation_id, user_id=user.id).first()
    if not membership or membership.role != "admin":
        raise HTTPException(403, "Only admins can add members")
    existing = db.query(ConversationMember).filter_by(conversation_id=conversation_id, user_id=req.user_id).first()
    if existing:
        raise HTTPException(400, "User is already a member")
    new_user = db.query(User).filter_by(id=req.user_id).first()
    if not new_user:
        raise HTTPException(404, "User not found")
    db.add(ConversationMember(conversation_id=conversation_id, user_id=req.user_id, role="member"))
    db.commit()
    return {"message": "Member added"}


@router.delete("/{conversation_id}/members/{user_id}")
def remove_member(conversation_id: str, user_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    membership = db.query(ConversationMember).filter_by(conversation_id=conversation_id, user_id=user.id).first()
    if not membership or membership.role != "admin":
        raise HTTPException(403, "Only admins can remove members")
    if user_id == user.id:
        raise HTTPException(400, "Use leave endpoint to leave the group")
    target = db.query(ConversationMember).filter_by(conversation_id=conversation_id, user_id=user_id).first()
    if not target:
        raise HTTPException(404, "Member not found")
    db.delete(target)
    db.commit()
    return {"message": "Member removed"}


@router.delete("/{conversation_id}/leave")
def leave_group(conversation_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    membership = db.query(ConversationMember).filter_by(conversation_id=conversation_id, user_id=user.id).first()
    if not membership:
        raise HTTPException(404, "Not a member of this group")
    conv = db.query(Conversation).filter_by(id=conversation_id).first()
    if conv.type != "group":
        raise HTTPException(400, "Can only leave groups")
    db.delete(membership)
    remaining = db.query(ConversationMember).filter_by(conversation_id=conversation_id).count()
    if remaining == 0:
        db.delete(conv)
    db.commit()
    return {"message": "Left group"}