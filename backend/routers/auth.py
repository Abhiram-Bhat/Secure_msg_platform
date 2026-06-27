import uuid
from fastapi import APIRouter, Depends, HTTPException, Header
from sqlalchemy.orm import Session
from database import get_db
from models import User, Session as UserSession
from schemas import RegisterRequest, LoginRequest, VerifyOTPRequest, UserResponse

router = APIRouter(prefix="/api/auth", tags=["auth"])

MOCK_OTP = "123456"
pending_registrations = {}


@router.post("/register")
def register(req: RegisterRequest, db: Session = Depends(get_db)):
    existing = db.query(User).filter_by(phone_number=req.phone_number).first()
    if existing:
        raise HTTPException(400, "Phone number already registered")
    if req.username:
        existing_uname = db.query(User).filter_by(username=req.username).first()
        if existing_uname:
            raise HTTPException(400, "Username already taken")
    pending_registrations[req.phone_number] = req
    return {"message": "OTP sent", "otp": MOCK_OTP}


@router.post("/verify-register")
def verify_register(req: VerifyOTPRequest, db: Session = Depends(get_db)):
    if req.otp != MOCK_OTP:
        raise HTTPException(400, "Invalid OTP")
    reg_data = pending_registrations.pop(req.phone_number, None)
    if not reg_data:
        raise HTTPException(400, "No pending registration. Please register first.")
    user = User(
        phone_number=reg_data.phone_number,
        username=reg_data.username,
        display_name=reg_data.display_name,
        avatar_color=reg_data.avatar_color or "#3B82F6",
    )
    db.add(user)
    db.flush()
    token = str(uuid.uuid4())
    session = UserSession(user_id=user.id, token=token)
    db.add(session)
    db.commit()
    db.refresh(user)
    return {
        "token": token,
        "user": UserResponse(
            id=user.id,
            phone_number=user.phone_number,
            username=user.username,
            display_name=user.display_name,
            avatar_color=user.avatar_color,
            about=user.about,
            online=user.online,
            last_seen=user.last_seen.isoformat(),
        ).model_dump(),
    }


@router.post("/login")
def login(req: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter_by(phone_number=req.phone_number).first()
    if not user:
        raise HTTPException(404, "Account not found. Please register.")
    return {"message": "OTP sent", "otp": MOCK_OTP}


@router.post("/verify-login")
def verify_login(req: VerifyOTPRequest, db: Session = Depends(get_db)):
    if req.otp != MOCK_OTP:
        raise HTTPException(400, "Invalid OTP")
    user = db.query(User).filter_by(phone_number=req.phone_number).first()
    if not user:
        raise HTTPException(404, "User not found")
    token = str(uuid.uuid4())
    session = UserSession(user_id=user.id, token=token)
    db.add(session)
    db.commit()
    db.refresh(user)
    return {
        "token": token,
        "user": UserResponse(
            id=user.id,
            phone_number=user.phone_number,
            username=user.username,
            display_name=user.display_name,
            avatar_color=user.avatar_color,
            about=user.about,
            online=user.online,
            last_seen=user.last_seen.isoformat(),
        ).model_dump(),
    }


@router.post("/logout")
def logout(authorization: str = Header(default=None), db: Session = Depends(get_db)):
    if authorization and authorization.startswith("Bearer "):
        token = authorization.split("Bearer ", 1)[1].strip()
        session = db.query(UserSession).filter_by(token=token).first()
        if session:
            db.delete(session)
            db.commit()
    return {"message": "Logged out"}


@router.get("/me")
def get_me(authorization: str = Header(default=None), db: Session = Depends(get_db)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401, "Invalid token")
    token = authorization.split("Bearer ", 1)[1].strip()
    session = db.query(UserSession).filter_by(token=token).first()
    if not session:
        raise HTTPException(401, "Invalid token")
    user = db.query(User).filter_by(id=session.user_id).first()
    if not user:
        raise HTTPException(401, "User not found")
    return UserResponse(
        id=user.id,
        phone_number=user.phone_number,
        username=user.username,
        display_name=user.display_name,
        avatar_color=user.avatar_color,
        about=user.about,
        online=user.online,
        last_seen=user.last_seen.isoformat(),
    ).model_dump()