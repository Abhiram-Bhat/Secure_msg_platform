from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from models import User, Session as UserSession, Contact, Conversation, ConversationMember, Message
import uuid


def seed_database(db: Session):
    if db.query(User).first():
        return

    users_data = [
        {"phone_number": "+1234567001", "username": "alice_j", "display_name": "Alice Johnson", "avatar_color": "#3B82F6", "about": "Hey there! I am using Signal"},
        {"phone_number": "+1234567002", "username": "bob_s", "display_name": "Bob Smith", "avatar_color": "#10B981", "about": "Available"},
        {"phone_number": "+1234567003", "username": "carol_w", "display_name": "Carol Williams", "avatar_color": "#F59E0B", "about": "At work"},
        {"phone_number": "+1234567004", "username": "david_b", "display_name": "David Brown", "avatar_color": "#EF4444", "about": "Busy"},
        {"phone_number": "+1234567005", "username": "eve_d", "display_name": "Eve Davis", "avatar_color": "#8B5CF6", "about": "On vacation 🏖️"},
        {"phone_number": "+1234567006", "username": "frank_m", "display_name": "Frank Miller", "avatar_color": "#EC4899", "about": "Coffee lover ☕"},
    ]

    users = []
    for ud in users_data:
        user = User(**ud, online=False, last_seen=datetime.utcnow() - timedelta(minutes=30))
        db.add(user)
        users.append(user)
    db.flush()

    # Contacts: Alice has Bob, Carol, David, Eve. Bob has Alice, Carol.
    contacts_pairs = [
        (0, 1), (0, 2), (0, 3), (0, 4),
        (1, 0), (1, 2),
        (2, 0), (2, 1),
        (3, 0),
        (4, 0), (4, 5),
        (5, 4),
    ]
    for i, j in contacts_pairs:
        c = Contact(user_id=users[i].id, contact_user_id=users[j].id)
        db.add(c)
    db.flush()

    now = datetime.utcnow()

    # Direct conversations
    direct_pairs = [(0, 1), (0, 2), (0, 3), (1, 2), (4, 5)]
    direct_convs = []
    for i, j in direct_pairs:
        conv = Conversation(type="direct", created_at=now - timedelta(hours=5))
        db.add(conv)
        db.flush()
        db.add(ConversationMember(conversation_id=conv.id, user_id=users[i].id))
        db.add(ConversationMember(conversation_id=conv.id, user_id=users[j].id))
        direct_convs.append((conv, i, j))

    # Group conversations
    group1 = Conversation(type="group", name="Project Team", avatar_color="#6366F1", created_by=users[0].id, created_at=now - timedelta(hours=10))
    db.add(group1)
    db.flush()
    for idx in [0, 1, 2, 3]:
        role = "admin" if idx == 0 else "member"
        db.add(ConversationMember(conversation_id=group1.id, user_id=users[idx].id, role=role))

    group2 = Conversation(type="group", name="Weekend Plans", avatar_color="#F97316", created_by=users[4].id, created_at=now - timedelta(hours=8))
    db.add(group2)
    db.flush()
    for idx in [0, 4, 5]:
        role = "admin" if idx == 4 else "member"
        db.add(ConversationMember(conversation_id=group2.id, user_id=users[idx].id, role=role))
    db.flush()

    # Messages for Alice-Bob conversation
    ab_conv = direct_convs[0][0]
    ab_messages = [
        (users[0].id, "Hey Bob! How's it going?", now - timedelta(hours=4, minutes=50)),
        (users[1].id, "Hi Alice! Doing great, thanks. How about you?", now - timedelta(hours=4, minutes=48)),
        (users[0].id, "Pretty good! Are we still on for the meeting tomorrow?", now - timedelta(hours=4, minutes=45)),
        (users[1].id, "Yes, 10 AM works for me. I'll prepare the slides tonight.", now - timedelta(hours=4, minutes=42)),
        (users[0].id, "Perfect. I'll handle the demo part.", now - timedelta(hours=4, minutes=40)),
        (users[1].id, "Sounds like a plan! 👍", now - timedelta(hours=4, minutes=38)),
        (users[0].id, "Also, did you see Carol's email about the new requirements?", now - timedelta(hours=2, minutes=10)),
        (users[1].id, "Yeah, I think we need to discuss those in the meeting. Some of them are quite significant.", now - timedelta(hours=2, minutes=5)),
        (users[0].id, "Agreed. Let's make sure we have enough time.", now - timedelta(hours=2)),
        (users[1].id, "I'll add it to the agenda. See you tomorrow!", now - timedelta(hours=1, minutes=50)),
    ]
    for sender_id, content, ts in ab_messages:
        msg = Message(conversation_id=ab_conv.id, sender_id=sender_id, content=content, status="read", created_at=ts)
        db.add(msg)
    # Set unread for Alice on last few from Bob
    db.query(ConversationMember).filter_by(conversation_id=ab_conv.id, user_id=users[0].id).update({"unread_count": 0, "last_read_at": now})
    db.query(ConversationMember).filter_by(conversation_id=ab_conv.id, user_id=users[1].id).update({"unread_count": 0, "last_read_at": now})

    # Messages for Alice-Carol conversation
    ac_conv = direct_convs[1][0]
    ac_messages = [
        (users[2].id, "Alice, can you review my PR when you get a chance?", now - timedelta(hours=3, minutes=30)),
        (users[0].id, "Sure! Which repo?", now - timedelta(hours=3, minutes=25)),
        (users[2].id, "The frontend one. It's the authentication refactor.", now - timedelta(hours=3, minutes=20)),
        (users[0].id, "Got it. I'll take a look this afternoon.", now - timedelta(hours=3, minutes=15)),
        (users[2].id, "Thanks! No rush though.", now - timedelta(hours=3, minutes=10)),
        (users[2].id, "Also, the design team sent new mockups. Have you seen them?", now - timedelta(minutes=45)),
        (users[2].id, "They changed the navigation structure significantly.", now - timedelta(minutes=44)),
    ]
    for sender_id, content, ts in ac_messages:
        msg = Message(conversation_id=ac_conv.id, sender_id=sender_id, content=content, status="delivered" if sender_id == users[0].id else "sent", created_at=ts)
        db.add(msg)
    db.query(ConversationMember).filter_by(conversation_id=ac_conv.id, user_id=users[0].id).update({"unread_count": 2, "last_read_at": now - timedelta(hours=3, minutes=10)})

    # Messages for Alice-David conversation
    ad_conv = direct_convs[2][0]
    ad_messages = [
        (users[3].id, "Hey Alice, quick question about the API", now - timedelta(hours=6)),
        (users[0].id, "Sure, what's up?", now - timedelta(hours=5, minutes=55)),
        (users[3].id, "Should the /users endpoint return paginated results?", now - timedelta(hours=5, minutes=50)),
        (users[0].id, "Yes, let's use cursor-based pagination. I'll send you the spec.", now - timedelta(hours=5, minutes=45)),
        (users[3].id, "Perfect, that's what I was thinking too.", now - timedelta(hours=5, minutes=40)),
    ]
    for sender_id, content, ts in ad_messages:
        msg = Message(conversation_id=ad_conv.id, sender_id=sender_id, content=content, status="read", created_at=ts)
        db.add(msg)
    db.query(ConversationMember).filter_by(conversation_id=ad_conv.id, user_id=users[0].id).update({"unread_count": 0, "last_read_at": now})

    # Messages for Bob-Carol conversation
    bc_conv = direct_convs[3][0]
    bc_messages = [
        (users[1].id, "Carol, do you have the test results from yesterday?", now - timedelta(hours=7)),
        (users[2].id, "Yes, I'll forward them to you.", now - timedelta(hours=6, minutes=50)),
        (users[1].id, "Great, thanks!", now - timedelta(hours=6, minutes=45)),
    ]
    for sender_id, content, ts in bc_messages:
        msg = Message(conversation_id=bc_conv.id, sender_id=sender_id, content=content, status="read", created_at=ts)
        db.add(msg)

    # Messages for Eve-Frank conversation
    ef_conv = direct_convs[4][0]
    ef_messages = [
        (users[4].id, "Frank, are you coming to the barbecue this weekend?", now - timedelta(hours=1, minutes=30)),
        (users[5].id, "Wouldn't miss it! What should I bring?", now - timedelta(hours=1, minutes=25)),
        (users[4].id, "Maybe some drinks? And your famous potato salad 😄", now - timedelta(hours=1, minutes=20)),
        (users[5].id, "Haha, you got it! I'll make a big batch.", now - timedelta(hours=1, minutes=15)),
        (users[4].id, "Awesome! See you Saturday at 3pm", now - timedelta(hours=1, minutes=10)),
    ]
    for sender_id, content, ts in ef_messages:
        msg = Message(conversation_id=ef_conv.id, sender_id=sender_id, content=content, status="read", created_at=ts)
        db.add(msg)

    # Messages for Project Team group
    g1_messages = [
        (users[0].id, "Team, let's sync up on the project status.", now - timedelta(hours=9, minutes=30)),
        (users[1].id, "Sounds good. I've completed the backend API.", now - timedelta(hours=9, minutes=25)),
        (users[2].id, "Frontend is about 70% done. Should be ready by Friday.", now - timedelta(hours=9, minutes=20)),
        (users[3].id, "I've finished the database migration scripts.", now - timedelta(hours=9, minutes=15)),
        (users[0].id, "Great progress everyone! Let's plan for testing next week.", now - timedelta(hours=9, minutes=10)),
        (users[1].id, "I can write the integration tests.", now - timedelta(hours=9, minutes=5)),
        (users[2].id, "I'll handle the E2E tests with Cypress.", now - timedelta(hours=9)),
        (users[3].id, "I'll set up the CI/CD pipeline for automated testing.", now - timedelta(hours=8, minutes=55)),
        (users[0].id, "Perfect. Let's meet Wednesday to finalize the testing plan.", now - timedelta(hours=8, minutes=50)),
        (users[1].id, "Works for me!", now - timedelta(hours=8, minutes=45)),
        (users[2].id, "👍", now - timedelta(hours=8, minutes=40)),
        (users[3].id, "See you all Wednesday.", now - timedelta(hours=8, minutes=35)),
    ]
    for sender_id, content, ts in g1_messages:
        msg = Message(conversation_id=group1.id, sender_id=sender_id, content=content, status="read", created_at=ts)
        db.add(msg)
    for idx in [0, 1, 2, 3]:
        db.query(ConversationMember).filter_by(conversation_id=group1.id, user_id=users[idx].id).update({"unread_count": 0, "last_read_at": now})

    # Messages for Weekend Plans group
    g2_messages = [
        (users[4].id, "So what's the plan for this weekend?", now - timedelta(hours=7, minutes=30)),
        (users[0].id, "I'm thinking hiking on Saturday?", now - timedelta(hours=7, minutes=25)),
        (users[5].id, "That sounds great! Which trail?", now - timedelta(hours=7, minutes=20)),
        (users[4].id, "How about the Ridge Trail? It's about 6 miles round trip.", now - timedelta(hours=7, minutes=15)),
        (users[0].id, "Perfect. Let's meet at the trailhead at 8 AM.", now - timedelta(hours=7, minutes=10)),
        (users[5].id, "I'll bring snacks and water!", now - timedelta(hours=7, minutes=5)),
        (users[4].id, "And I'll bring the first aid kit. Safety first! 🩹", now - timedelta(hours=7)),
        (users[0].id, "Don't forget sunscreen 😎", now - timedelta(hours=6, minutes=55)),
        (users[5].id, "Haha, yes! Last time I got burned so bad.", now - timedelta(hours=6, minutes=50)),
    ]
    for sender_id, content, ts in g2_messages:
        msg = Message(conversation_id=group2.id, sender_id=sender_id, content=content, status="read", created_at=ts)
        db.add(msg)
    for idx in [0, 4, 5]:
        db.query(ConversationMember).filter_by(conversation_id=group2.id, user_id=users[idx].id).update({"unread_count": 0, "last_read_at": now})

    db.commit()
    print("Database seeded successfully!")