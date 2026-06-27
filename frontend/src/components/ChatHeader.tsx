'use client';

import { ConversationDetail } from '@/types';
import { getInitials } from '@/lib/utils';

interface ChatHeaderProps {
  conversation: ConversationDetail | null;
  currentUserId: string;
  onBack: () => void;
  onInfo: () => void;
  typingText: string;
}

export default function ChatHeader({ conversation, currentUserId, onBack, onInfo, typingText }: ChatHeaderProps) {
  if (!conversation) return null;

  const isGroup = conversation.type === 'group';
  const otherMember = isGroup ? null : conversation.members.find(m => m.id !== currentUserId);
  const displayName = isGroup ? conversation.name! : (otherMember?.display_name || 'Unknown');
  const avatarColor = isGroup ? conversation.avatar_color : (otherMember?.avatar_color || '#999');
  const isOnline = !isGroup && otherMember?.online;
  const subtitle = typingText
    || (isGroup ? `${conversation.members.length} members` : (isOnline ? 'Online' : 'Offline'));

  return (
    <div className="flex items-center gap-3 px-4 py-2.5 border-b border-signal-surface-2 dark:border-gray-700 bg-signal-surface dark:bg-signal-surface-dark shrink-0">
      <button
        onClick={onBack}
        className="sm:hidden w-9 h-9 rounded-full flex items-center justify-center text-signal-text-secondary dark:text-signal-text-secondary-dark hover:bg-signal-bg dark:hover:bg-signal-bg-dark transition-colors"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="15 18 9 12 15 6" />
        </svg>
      </button>

      <button onClick={onInfo} className="flex items-center gap-3 flex-1 min-w-0 text-left">
        <div className="relative shrink-0">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold"
            style={{ backgroundColor: avatarColor }}
          >
            {getInitials(displayName)}
          </div>
          {isOnline && (
            <div className="absolute bottom-0 right-0 w-3 h-3 bg-signal-green rounded-full border-2 border-signal-surface dark:border-signal-surface-dark" />
          )}
        </div>
        <div className="min-w-0">
          <div className="font-medium text-signal-text dark:text-signal-text-dark text-[15px] truncate">
            {displayName}
          </div>
          <div className={`text-xs truncate ${typingText ? 'text-signal-blue' : 'text-signal-text-secondary dark:text-signal-text-secondary-dark'}`}>
            {subtitle}
          </div>
        </div>
      </button>

      <div className="flex items-center gap-1 shrink-0">
        <button className="w-9 h-9 rounded-full flex items-center justify-center text-signal-text-secondary dark:text-signal-text-secondary-dark hover:bg-signal-bg dark:hover:bg-signal-bg-dark transition-colors" title="Voice call">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
          </svg>
        </button>
        <button className="w-9 h-9 rounded-full flex items-center justify-center text-signal-text-secondary dark:text-signal-text-secondary-dark hover:bg-signal-bg dark:hover:bg-signal-bg-dark transition-colors" title="Video call">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="23 7 16 12 23 17 23 7" />
            <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
          </svg>
        </button>
        <button className="w-9 h-9 rounded-full flex items-center justify-center text-signal-text-secondary dark:text-signal-text-secondary-dark hover:bg-signal-bg dark:hover:bg-signal-bg-dark transition-colors" title="Search">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
        </button>
      </div>
    </div>
  );
}