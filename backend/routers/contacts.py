from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import User, Contact
from auth_deps import get_current_user
from schemas import AddContactRequest, ContactResponse, UserResponse

router = APIRouter(prefix="/api/contacts", tags=["contacts"])


@router.get("")
def list_contacts(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    contacts = db.query(Contact).filter_by(user_id=user.id).all()
    result = []
    for c in contacts:
        contact_user = db.query(User).filter_by(id=c.contact_user_id).first()
        if contact_user:
            result.append(ContactResponse(
                id=c.id,
                contact_user=UserResponse(
                    id=contact_user.id,
                    phone_number=contact_user.phone_number,
                    username=contact_user.username,
                    display_name=contact_user.display_name,
                    avatar_color=contact_user.avatar_color,
                    about=contact_user.about,
                    online=contact_user.online,
                    last_seen=contact_user.last_seen.isoformat(),
                ),
                created_at=c.created_at.isoformat(),
            ).model_dump())
    return result


@router.post("")
def add_contact(req: AddContactRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    contact_user = db.query(User).filter_by(phone_number=req.contact_phone_number).first()
    if not contact_user:
        raise HTTPException(404, "User not found")
    if contact_user.id == user.id:
        raise HTTPException(400, "Cannot add yourself as a contact")
    existing = db.query(Contact).filter_by(user_id=user.id, contact_user_id=contact_user.id).first()
    if existing:
        raise HTTPException(400, "Contact already exists")
    contact = Contact(user_id=user.id, contact_user_id=contact_user.id)
    db.add(contact)
    db.commit()
    db.refresh(contact)
    return {"message": "Contact added"}


@router.get("/search")
def search_users(q: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    users = db.query(User).filter(
        User.id != user.id,
        (User.display_name.ilike(f"%{q}%") | User.phone_number.ilike(f"%{q}%") | User.username.ilike(f"%{q}%"))
    ).limit(20).all()
    return [UserResponse(
        id=u.id,
        phone_number=u.phone_number,
        username=u.username,
        display_name=u.display_name,
        avatar_color=u.avatar_color,
        about=u.about,
        online=u.online,
        last_seen=u.last_seen.isoformat(),
    ).model_dump() for u in users]


@router.delete("/{contact_id}")
def remove_contact(contact_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    contact = db.query(Contact).filter_by(id=contact_id, user_id=user.id).first()
    if not contact:
        raise HTTPException(404, "Contact not found")
    db.delete(contact)
    db.commit()
    return {"message": "Contact removed"}