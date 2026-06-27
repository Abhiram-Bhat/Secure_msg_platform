from fastapi import Depends, HTTPException, Header
from sqlalchemy.orm import Session
from database import get_db
from models import User, Session as UserSession


def get_current_user(authorization: str = Header(default=None), db: Session = Depends(get_db)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401, "Invalid or missing authorization header")
    token = authorization.split("Bearer ", 1)[1].strip()
    if not token:
        raise HTTPException(401, "Empty token")
    session = db.query(UserSession).filter_by(token=token).first()
    if not session:
        raise HTTPException(401, "Invalid token")
    user = db.query(User).filter_by(id=session.user_id).first()
    if not user:
        raise HTTPException(401, "User not found")
    return user