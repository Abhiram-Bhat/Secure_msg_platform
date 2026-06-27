'use client';

import { useState, useRef, useEffect } from 'react';
import { Message } from '@/types';

interface ChatInputProps {
  onSend: (content: string, replyToId?: string) => void;
  onTyping: () => void;
  onStopTyping: () => void;
  replyTo: Message | null;
  onCancelReply: () => void;
  disabled?: boolean;
}

export default function ChatInput({ onSend, onTyping, onStopTyping, replyTo, onCancelReply, disabled }: ChatInputProps) {
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const typingTimerRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    if (inputRef.current) inputRef.current.focus();
  }, [replyTo]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
    onTyping();
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(onStopTyping, 2000);
  };

  const handleSend = () => {
    if (!text.trim() || disabled) return;
    onSend(text.trim(), replyTo?.id);
    setText('');
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    onStopTyping();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="border-t border-signal-surface-2 dark:border-gray-700 bg-signal-surface dark:bg-signal-surface-dark px-4 py-2 shrink-0">
      {/* Reply preview */}
      {replyTo && (
        <div className="flex items-center gap-2 mb-2 px-3 py-2 bg-signal-bg dark:bg-signal-bg-dark rounded-lg border-l-2 border-signal-blue">
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-signal-blue">{replyTo.sender_name}</div>
            <div className="text-xs text-signal-text-secondary dark:text-signal-text-secondary-dark truncate">{replyTo.content}</div>
          </div>
          <button onClick={onCancelReply} className="text-signal-text-secondary dark:text-signal-text-secondary-dark hover:text-signal-text dark:hover:text-signal-text-dark shrink-0">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
          </button>
        </div>
      )}

      <div className="flex items-end gap-2">
        <button className="w-10 h-10 rounded-full flex items-center justify-center text-signal-text-secondary dark:text-signal-text-secondary-dark hover:bg-signal-bg dark:hover:bg-signal-bg-dark transition-colors shrink-0 mb-0.5" title="Attach file">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
          </svg>
        </button>

        <div className="flex-1 bg-signal-bg dark:bg-signal-bg-dark rounded-3xl px-4 py-2 min-h-[40px] flex items-center">
          <textarea
            ref={inputRef}
            value={text}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder="Type a message"
            rows={1}
            className="flex-1 bg-transparent text-signal-text dark:text-signal-text-dark text-[15px] placeholder:text-signal-text-secondary dark:placeholder:text-signal-text-secondary-dark focus:outline-none resize-none max-h-32"
            style={{ height: 'auto', minHeight: '20px' }}
            onInput={(e) => {
              const target = e.target as HTMLTextAreaElement;
              target.style.height = 'auto';
              target.style.height = Math.min(target.scrollHeight, 128) + 'px';
            }}
            disabled={disabled}
          />
        </div>

        <button className="w-10 h-10 rounded-full flex items-center justify-center text-signal-text-secondary dark:text-signal-text-secondary-dark hover:bg-signal-bg dark:hover:bg-signal-bg-dark transition-colors shrink-0 mb-0.5" title="Emoji">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <path d="M8 14s1.5 2 4 2 4-2 4-2" />
            <line x1="9" y1="9" x2="9.01" y2="9" />
            <line x1="15" y1="9" x2="15.01" y2="9" />
          </svg>
        </button>

        <button
          onClick={handleSend}
          disabled={!text.trim() || disabled}
          className="w-10 h-10 rounded-full flex items-center justify-center text-white bg-signal-blue disabled:opacity-40 hover:bg-blue-600 transition-colors shrink-0 mb-0.5"
          title="Send"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="22" y1="2" x2="11" y2="13" />
            <polygon points="22 2 15 22 11 13 2 9 22 2" />
          </svg>
        </button>
      </div>
    </div>
  );
}