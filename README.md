# Signal Clone — Secure Messaging Platform

A functional clone of the Signal messaging application with real-time messaging, group chats, and a privacy-focused interface.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14, TypeScript, Tailwind CSS |
| Backend | Python 3.9+, FastAPI |
| Database | SQLite with SQLAlchemy ORM |
| Real-time | Native WebSockets |

## Architecture

The application follows a standard client-server architecture with a separate real-time communication layer.

```
┌──────────────────┐       REST API        ┌──────────────────┐
│                  │  ◄──────────────────►  │                  │
│   Next.js        │                        │   FastAPI        │
│   :3000          │       WebSocket        │   :8000          │
│                  │  ◄──────────────────►  │                  │
└──────────────────┘                        └────────┬─────────┘
                                                      │
                                              ┌───────▼───────┐
                                              │   SQLite      │
                                              │   signal.db   │
                                              └───────────────┘
```

- **REST API** handles authentication, CRUD operations for contacts, conversations, and messages, plus search.
- **WebSocket** handles all real-time events: new messages, typing indicators, read receipts, online/offline status, and message reactions.
- **Next.js** proxies `/api/*` requests to the backend via `rewrites` in `next.config.js`, avoiding CORS issues during development.

## Database Schema

```
users
├── id              TEXT (UUID, PK)
├── phone_number    TEXT (unique)
├── username        TEXT (unique, nullable)
├── display_name    TEXT
├── avatar_color    TEXT
├── about           TEXT
├── online          BOOLEAN
├── last_seen       DATETIME
└── created_at      DATETIME

sessions
├── id              TEXT (UUID, PK)
├── user_id         TEXT (FK → users)
├── token           TEXT (unique)
└── created_at      DATETIME

contacts
├── id              TEXT (UUID, PK)
├── user_id         TEXT (FK → users)
├── contact_user_id TEXT (FK → users)
└── created_at      DATETIME

conversations
├── id              TEXT (UUID, PK)
├── type            TEXT ("direct" | "group")
├── name            TEXT (nullable, for groups)
├── avatar_color    TEXT
├── created_by      TEXT (FK → users, nullable)
└── created_at      DATETIME

conversation_members
├── id              TEXT (UUID, PK)
├── conversation_id TEXT (FK → conversations)
├── user_id         TEXT (FK → users)
├── role            TEXT ("admin" | "member")
├── unread_count    INTEGER (default 0)
├── last_read_at    DATETIME (nullable)
└── joined_at       DATETIME

messages
├── id              TEXT (UUID, PK)
├── conversation_id TEXT (FK → conversations)
├── sender_id       TEXT (FK → users)
├── content         TEXT
├── message_type    TEXT ("text")
├── reply_to_id     TEXT (FK → messages, nullable)
├── status          TEXT ("sent" | "delivered" | "read")
├── reaction        TEXT (nullable, emoji)
├── expires_at      DATETIME (nullable)
└── created_at      DATETIME

message_reads
├── id              TEXT (UUID, PK)
├── message_id      TEXT (FK → messages)
├── user_id         TEXT (FK → users)
└── read_at         DATETIME
```

**Key relationships:**
- `conversation_members` is a junction table between `users` and `conversations`.
- Direct conversations always have exactly 2 members. Groups have 2 or more.
- `messages.reply_to_id` enables quoted/reply messages within the same conversation.
- `conversation_members.unread_count` is maintained per-member for efficient badge display without counting queries.

## API Overview

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Start registration with phone number |
| POST | `/api/auth/verify-register` | Verify OTP and create account |
| POST | `/api/auth/login` | Start login with phone number |
| POST | `/api/auth/verify-login` | Verify OTP and receive session token |
| POST | `/api/auth/logout` | Invalidate session |
| GET | `/api/auth/me` | Get current authenticated user |

All authenticated endpoints require an `Authorization: Bearer <token>` header.

### Contacts

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/contacts` | List all contacts |
| POST | `/api/contacts` | Add a contact by phone number |
| GET | `/api/contacts/search?q=` | Search users by name, phone, or username |
| DELETE | `/api/contacts/{id}` | Remove a contact |

### Conversations

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/conversations` | List conversations with last message and unread count |
| POST | `/api/conversations/direct?other_user_id=` | Create or retrieve a direct conversation |
| POST | `/api/conversations/group` | Create a new group |
| GET | `/api/conversations/{id}` | Get conversation details and members |
| PUT | `/api/conversations/{id}` | Update group name or color (admin only) |
| POST | `/api/conversations/{id}/members` | Add a member to group (admin only) |
| DELETE | `/api/conversations/{id}/members/{user_id}` | Remove a member (admin only) |
| DELETE | `/api/conversations/{id}/leave` | Leave a group |

### Messages

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/conversations/{id}/messages` | Get all messages in a conversation |
| POST | `/api/conversations/{id}/messages` | Send a message (supports `reply_to_id`) |
| POST | `/api/conversations/{id}/read` | Mark all messages as read |
| POST | `/api/messages/{id}/react` | Add or remove a reaction (send `null` to remove) |

### WebSocket Events

Connected at `ws://localhost:8000/ws/{user_id}?token=<token>`

**Client to Server:**
- `typing` — `{ conversation_id }`
- `stop_typing` — `{ conversation_id }`

**Server to Client:**
- `new_message` — `{ message, conversation_id }`
- `message_delivered` — `{ message_id, conversation_id }`
- `message_read` — `{ conversation_id, reader_id }`
- `message_reaction` — `{ message_id, reaction, user_id }`
- `typing` — `{ user_id, conversation_id, display_name }`
- `stop_typing` — `{ user_id, conversation_id }`
- `user_online` — `{ user_id }`
- `user_offline` — `{ user_id }`

## Setup

### Prerequisites
- Python 3.9 or later
- Node.js 18 or later
- npm

### Backend

```bash
cd backend
pip install -r requirements.txt
python main.py
```

The server starts at `http://localhost:8000` and automatically seeds the database on first run.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The app starts at `http://localhost:3000`.

### Seeded Data

Six demo accounts are added. The verification OTP for all accounts is `123456`.

| Phone Number | Display Name | Username |
|-------------|-------------|----------|
| +1234567001 | Alice Johnson | alice_j |
| +1234567002 | Bob Smith | bob_s |
| +1234567003 | Carol Williams | carol_w |
| +1234567004 | David Brown | david_b |
| +1234567005 | Eve Davis | eve_d |
| +1234567006 | Frank Miller | frank_m |

Pre-seeded conversations include direct chats between several users and two groups ("Project Team" and "Weekend Plans") with realistic message histories.

## Features Implemented

**Core:**
- Phone-based registration and login with mocked OTP verification
- Contact management and user search
- Real-time one-on-one and group messaging via WebSockets
- Message timestamps, delivery receipts (single check), and read receipts (double blue checks)
- Typing indicators
- Conversation list sorted by most recent activity with unread badges
- Online/last-seen status indicators
- Group creation with member management and admin controls

**Bonus:**
- Message reactions (emoji)
- Reply-to / quoted messages
- Responsive layout (mobile sidebar toggle, desktop split view)
- WebSocket auto-reconnection with visual indicator
- Optimistic message sending with status transitions

## Placeholder Sections

The following features are represented in the UI as non-functional entries pointing to "Coming Soon":
- Voice and video calls
- Stories
- Linked devices
- Disappearing messages
- Dark mode toggle
- Notification and privacy settings
- File attachments

## Assumptions

- Phone number verification uses a fixed OTP (`123456`) rather than actual SMS delivery.
- End-to-end encryption is simulated — the UI displays a lock icon and "encrypted" banner, but messages are stored in plaintext in SQLite.
- The system is designed for a single server instance. No horizontal scaling or session replication is handled.
- Authentication uses simple bearer tokens stored in localStorage. No refresh token rotation or token expiry is implemented.
- The database file (`signal.db`) is created relative to the backend working directory. In a production environment, an absolute path or environment variable would be used.
- Message status transitions follow a simplified model: `sending → delivered → read`. The `sent` state is skipped in the normal flow since WebSocket delivery confirmation is near-instant on localhost.
```

Abhiram T A
abhiramta267@gmail.com
9482598409