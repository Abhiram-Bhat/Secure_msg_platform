from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class RegisterRequest(BaseModel):
    phone_number: str
    display_name: str
    username: Optional[str] = None
    avatar_color: Optional[str] = "#3B82F6"


class LoginRequest(BaseModel):
    phone_number: str


class VerifyOTPRequest(BaseModel):
    phone_number: str
    otp: str


class AddContactRequest(BaseModel):
    contact_phone_number: str


class CreateGroupRequest(BaseModel):
    name: str
    member_ids: List[str]
    avatar_color: Optional[str] = "#3B82F6"


class UpdateGroupRequest(BaseModel):
    name: Optional[str] = None
    avatar_color: Optional[str] = None


class SendMessageRequest(BaseModel):
    content: str
    reply_to_id: Optional[str] = None


class ReactMessageRequest(BaseModel):
    reaction: Optional[str] = None


class AddMemberRequest(BaseModel):
    user_id: str


class UserResponse(BaseModel):
    id: str
    phone_number: str
    username: Optional[str]
    display_name: str
    avatar_color: str
    about: str
    online: bool
    last_seen: str

    class Config:
        from_attributes = True


class ContactResponse(BaseModel):
    id: str
    contact_user: UserResponse
    created_at: str

    class Config:
        from_attributes = True


class ConversationResponse(BaseModel):
    id: str
    type: str
    display_name: str
    avatar_color: str
    online: Optional[bool]
    last_message: Optional[str]
    last_message_sender_id: Optional[str]
    last_message_at: Optional[str]
    unread_count: int
    member_count: Optional[int] = None


class ConversationDetailResponse(BaseModel):
    id: str
    type: str
    name: Optional[str]
    avatar_color: str
    created_by: Optional[str]
    members: List[UserResponse]


class MessageResponse(BaseModel):
    id: str
    conversation_id: str
    sender_id: str
    sender_name: str
    sender_color: str
    content: str
    message_type: str
    reply_to_id: Optional[str]
    reply_to_content: Optional[str]
    reply_to_sender_name: Optional[str]
    status: str
    reaction: Optional[str]
    created_at: str

    class Config:
        from_attributes = True