'use client';

import { useState, useMemo } from 'react';
import { Conversation, User } from '@/types';
import ConversationItem from './ConversationItem';
import { getInitials } from '@/lib/utils';

interface SidebarProps {
  conversations: Conversation[];
  currentUserId: string;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onSettings: () => void;
  user: User;
}

export default function Sidebar({ conversations, currentUserId, selectedId, onSelect, onNewChat, onSettings, user }: SidebarProps) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!search.trim()) return conversations;
    const q = search.toLowerCase();
    return conversations.filter(c => c.display_name.toLowerCase().includes(q));
  }, [conversations, search]);

  return (
    <div className="w-full sm:w-80 lg:w-96 h-full flex flex-col bg-signal-surface dark:bg-signal-surface-dark border-r border-signal-surface-2 dark:border-gray-700">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-signal-surface-2 dark:border-gray-700">
        <button
          onClick={onSettings}
          className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0 hover:opacity-90 transition-opacity"
          style={{ backgroundColor: user.avatar_color }}
        >
          {getInitials(user.display_name)}
        </button>
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search or start new chat"
          className="flex-1 px-4 py-2 rounded-full bg-signal-bg dark:bg-signal-bg-dark text-signal-text dark:text-signal-text-dark text-sm placeholder:text-signal-text-secondary dark:placeholder:text-signal-text-secondary-dark focus:outline-none"
        />
        <button
          onClick={onNewChat}
          className="w-10 h-10 rounded-full flex items-center justify-center text-signal-text-secondary dark:text-signal-text-secondary-dark hover:bg-signal-bg dark:hover:bg-signal-bg-dark transition-colors shrink-0"
          title="New chat"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            <line x1="12" y1="8" x2="12" y2="14" />
            <line x1="9" y1="11" x2="15" y2="11" />
          </svg>
        </button>
      </div>

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-signal-text-secondary dark:text-signal-text-secondary-dark text-sm">
            {search ? 'No conversations found' : 'No conversations yet'}
          </div>
        ) : (
          filtered.map(conv => (
            <ConversationItem
              key={conv.id}
              conversation={conv}
              currentUserId={currentUserId}
              isSelected={conv.id === selectedId}
              onClick={() => onSelect(conv.id)}
            />
          ))
        )}
      </div>
    </div>
  );
}