'use client';

import { useState } from 'react';
import { Message } from '@/types';
import { formatMessageTime, getInitials } from '@/lib/utils';

interface MessageBubbleProps {
  message: Message;
  isOwn: boolean;
  isGroup: boolean;
  showSender: boolean;
  currentUserId: string;
  onReply: (msg: Message) => void;
  onReact: (msgId: string) => void;
  isLastInGroup: boolean;
}

const REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];

export default function MessageBubble({ message, isOwn, isGroup, showSender, currentUserId, onReply, onReact, isLastInGroup }: MessageBubbleProps) {
  const [showActions, setShowActions] = useState(false);
  const [showReactions, setShowReactions] = useState(false);

  const statusIcon = () => {
    if (!isOwn) return null;
    if (message.status === 'sending') {
      return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-signal-text-secondary dark:text-signal-text-secondary-dark"><circle cx="12" cy="12" r="10" /></svg>;
    }
    if (message.status === 'sent') {
      return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-signal-text-secondary dark:text-signal-text-secondary-dark"><polyline points="20 6 9 17 4 12" /></svg>;
    }
    const color = message.status === 'read' ? 'text-signal-blue' : 'text-signal-text-secondary dark:text-signal-text-secondary-dark';
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={color}>
        <polyline points="18 6 7 17 2 12" />
        <polyline points="22 6 11 17" />
      </svg>
    );
  };

  return (
    <div
      className={`flex ${isOwn ? 'justify-end' : 'justify-start'} ${isLastInGroup ? 'mb-2' : 'mb-0.5'} animate-fade-in`}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => { setShowActions(false); setShowReactions(false); }}
    >
      <div className={`relative max-w-[65%] ${isOwn ? 'items-end' : 'items-start'} flex flex-col`}>
        {/* Sender name for groups */}
        {isGroup && !isOwn && showSender && (
          <span className="text-xs font-medium ml-3 mb-0.5" style={{ color: message.sender_color }}>
            {message.sender_name}
          </span>
        )}

        {/* Reply preview */}
        {message.reply_to_content && (
          <div
            className={`mx-1 mb-0.5 px-3 py-1.5 rounded-lg border-l-2 text-xs max-w-full ${
              isOwn
                ? 'bg-blue-50 dark:bg-blue-900/20 border-signal-blue/50 text-blue-800 dark:text-blue-200'
                : 'bg-signal-surface-2/50 dark:bg-gray-700/50 border-gray-400 dark:border-gray-500 text-signal-text-secondary dark:text-signal-text-secondary-dark'
            }`}
          >
            <span className="font-medium block">{message.reply_to_sender_name}</span>
            <span className="line-clamp-1">{message.reply_to_content}</span>
          </div>
        )}

        {/* Bubble */}
        <div className="flex items-end gap-1">
          {!isOwn && isGroup && showSender && (
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
              style={{ backgroundColor: message.sender_color }}
            >
              {getInitials(message.sender_name)}
            </div>
          )}

          <div
            className={`relative px-3 py-1.5 ${
              isOwn
                ? 'bg-signal-blue dark:bg-signal-blue-dark text-white rounded-2xl rounded-br-md'
                : 'bg-signal-bubble dark:bg-signal-bubble-dark text-signal-text dark:text-signal-text-dark rounded-2xl rounded-bl-md shadow-sm'
            }`}
          >
            <p className="text-[15px] leading-relaxed whitespace-pre-wrap break-words">{message.content}</p>
            <div className={`flex items-center justify-end gap-1 mt-0.5 -mb-0.5`}>
              <span className={`text-[11px] ${isOwn ? 'text-white/60' : 'text-signal-text-secondary dark:text-signal-text-secondary-dark'}`}>
                {formatMessageTime(message.created_at)}
              </span>
              {statusIcon()}
            </div>
          </div>
        </div>

        {/* Reaction */}
        {message.reaction && (
          <div className={`mt-0.5 ${isOwn ? 'self-end mr-1' : 'self-start ml-1'}`}>
            <span className="text-sm bg-signal-surface dark:bg-signal-surface-dark rounded-full px-2 py-0.5 shadow-sm border border-signal-surface-2 dark:border-gray-600">
              {message.reaction}
            </span>
          </div>
        )}

        {/* Action buttons */}
        {showActions && (
          <div className={`absolute ${isOwn ? 'left-0 -translate-x-full' : 'right-0 translate-x-full'} top-0 flex items-center gap-0.5 mx-1`}>
            <button
              onClick={() => onReact(message.id)}
              className="w-7 h-7 rounded-full bg-signal-surface dark:bg-signal-surface-dark shadow-md flex items-center justify-center text-signal-text-secondary dark:text-signal-text-secondary-dark hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-sm"
            >
              😊
            </button>
            <button
              onClick={() => onReply(message)}
              className="w-7 h-7 rounded-full bg-signal-surface dark:bg-signal-surface-dark shadow-md flex items-center justify-center text-signal-text-secondary dark:text-signal-text-secondary-dark hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 17 4 12 9 7" /><path d="M20 18v-2a4 4 0 0 0-4-4H4" />
              </svg>
            </button>
          </div>
        )}

        {/* Reaction picker */}
        {showReactions && (
          <div className={`absolute ${isOwn ? 'left-0 -translate-x-full' : 'right-0 translate-x-full'} top-8 mx-1 bg-signal-surface dark:bg-signal-surface-dark rounded-full shadow-lg flex items-center gap-0.5 p-1 border border-signal-surface-2 dark:border-gray-600 z-10`}>
            {REACTIONS.map(r => (
              <button
                key={r}
                onClick={() => { onReact(message.id); setShowReactions(false); }}
                className="w-8 h-8 rounded-full hover:bg-signal-bg dark:hover:bg-signal-bg-dark flex items-center justify-center text-lg transition-colors"
              >
                {r}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}