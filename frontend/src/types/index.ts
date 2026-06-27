export interface User {
  id: string;
  phone_number: string;
  username: string | null;
  display_name: string;
  avatar_color: string;
  about: string;
  online: boolean;
  last_seen: string;
}

export interface Conversation {
  id: string;
  type: 'direct' | 'group';
  display_name: string;
  avatar_color: string;
  online: boolean | null;
  last_message: string | null;
  last_message_sender_id: string | null;
  last_message_at: string | null;
  unread_count: number;
  member_count?: number;
}

export interface ConversationDetail {
  id: string;
  type: 'direct' | 'group';
  name: string | null;
  avatar_color: string;
  created_by: string | null;
  members: User[];
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  sender_name: string;
  sender_color: string;
  content: string;
  message_type: string;
  reply_to_id: string | null;
  reply_to_content: string | null;
  reply_to_sender_name: string | null;
  status: 'sending' | 'sent' | 'delivered' | 'read';
  reaction: string | null;
  created_at: string;
}

export interface TypingUser {
  user_id: string;
  display_name: string;
  timer: NodeJS.Timeout;
}