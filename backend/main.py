from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from database import engine, Base, get_db
from models import User, Session as UserSession
from ws_manager import ws_manager
from seed import seed_database
import routers.auth
import routers.contacts
import routers.conversations
import routers.messages

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Signal Clone API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(routers.auth.router)
app.include_router(routers.contacts.router)
app.include_router(routers.conversations.router)
app.include_router(routers.messages.router)


@app.on_event("startup")
def startup():
    db = next(get_db())
    try:
        seed_database(db)
    finally:
        db.close()


@app.websocket("/ws/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: str, token: str = Query(...)):
    db = next(get_db())
    try:
        session = db.query(UserSession).filter_by(token=token, user_id=user_id).first()
        if not session:
            await websocket.close(code=4001)
            return

        user = db.query(User).filter_by(id=user_id).first()
        if not user:
            await websocket.close(code=4001)
            return

        user.online = True
        db.commit()

        await ws_manager.connect(user_id, websocket)

        # Notify contacts that user is online
        memberships = db.query(__import__('models').ConversationMember).filter_by(user_id=user_id).all()
        conv_ids = [m.conversation_id for m in memberships]
        if conv_ids:
            all_members = db.query(__import__('models').ConversationMember).filter(
                __import__('models').ConversationMember.conversation_id.in_(conv_ids),
                __import__('models').ConversationMember.user_id != user_id
            ).all()
            for m in all_members:
                await ws_manager.send_to_user(m.user_id, {
                    "type": "user_online", "user_id": user_id
                })

        try:
            while True:
                data = await websocket.receive_json()
                event_type = data.get("type")

                if event_type == "typing":
                    conv_id = data.get("conversation_id")
                    if conv_id:
                        members = db.query(__import__('models').ConversationMember).filter_by(conversation_id=conv_id).all()
                        member_ids = [m.user_id for m in members]
                        await ws_manager.broadcast_to_conversation(
                            member_ids,
                            {
                                "type": "typing",
                                "user_id": user_id,
                                "conversation_id": conv_id,
                                "display_name": user.display_name,
                            },
                            exclude_user=user_id
                        )

                elif event_type == "stop_typing":
                    conv_id = data.get("conversation_id")
                    if conv_id:
                        members = db.query(__import__('models').ConversationMember).filter_by(conversation_id=conv_id).all()
                        member_ids = [m.user_id for m in members]
                        await ws_manager.broadcast_to_conversation(
                            member_ids,
                            {
                                "type": "stop_typing",
                                "user_id": user_id,
                                "conversation_id": conv_id,
                            },
                            exclude_user=user_id
                        )

        except WebSocketDisconnect:
            pass
        finally:
            ws_manager.disconnect(user_id, websocket)
            user.online = False
            user.last_seen = db.func.now()
            db.commit()

            # Notify that user is offline
            if conv_ids:
                for m in all_members:
                    await ws_manager.send_to_user(m.user_id, {
                        "type": "user_offline", "user_id": user_id
                    })

    finally:
        db.close()


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)