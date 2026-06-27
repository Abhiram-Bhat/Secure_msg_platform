'use client';

import { Conversation } from '@/types';
import { formatTime, getInitials, truncate } from '@/lib/utils';

interface ConversationItemProps {
  conversation: Conversation;
  currentUserId: string;
  isSelected: boolean;
  onClick: () => void;
}

export default function ConversationItem({ conversation, currentUserId, isSelected, onClick }: ConversationItemProps) {
  const isOwnMessage = conversation.last_message_sender_id === currentUserId;

  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-signal-bg dark:hover:bg-signal-bg-dark transition-colors text-left ${
        isSelected ? 'bg-signal-bg dark:bg-signal-bg-dark' : ''
      }`}
    >
      {/* Avatar */}
      <div className="relative shrink-0">
        <div
          className="w-12 h-12 rounded-full flex items-center justify-center text-white text-sm font-bold"
          style={{ backgroundColor: conversation.avatar_color }}
        >
          {getInitials(conversation.display_name)}
        </div>
        {conversation.type === 'direct' && conversation.online && (
          <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-signal-green rounded-full border-2 border-signal-surface dark:border-signal-surface-dark" />
        )}
        {conversation.type === 'group' && (
          <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 bg-signal-surface dark:bg-signal-surface-dark rounded-full flex items-center justify-center">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-signal-text-secondary dark:text-signal-text-secondary-dark">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-0.5">
          <span className="font-medium text-signal-text dark:text-signal-text-dark text-[15px] truncate">
            {conversation.display_name}
          </span>
          <span className={`text-xs shrink-0 ml-2 ${
            conversation.unread_count > 0
              ? 'text-signal-blue font-medium'
              : 'text-signal-text-secondary dark:text-signal-text-secondary-dark'
          }`}>
            {conversation.last_message_at ? formatTime(conversation.last_message_at) : ''}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <p className={`text-sm truncate ${
            conversation.unread_count > 0
              ? 'text-signal-text dark:text-signal-text-dark font-medium'
              : 'text-signal-text-secondary dark:text-signal-text-secondary-dark'
          }`}>
            {conversation.last_message
              ? `${isOwnMessage ? 'You: ' : ''}${truncate(conversation.last_message, 40)}`
              : 'No messages yet'}
          </p>
          {conversation.unread_count > 0 && (
            <span className="ml-2 shrink-0 w-5 h-5 bg-signal-blue text-white text-xs font-medium rounded-full flex items-center justify-center">
              {conversation.unread_count > 99 ? '99+' : conversation.unread_count}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}