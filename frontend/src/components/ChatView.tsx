'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Message, ConversationDetail, TypingUser } from '@/types';
import { apiFetch } from '@/lib/api';
import { useWebSocket } from '@/contexts/WebSocketContext';
import { useAuth } from '@/contexts/AuthContext';
import ChatHeader from './ChatHeader';
import MessageBubble from './MessageBubble';
import ChatInput from './ChatInput';

interface ChatViewProps {
  conversation: ConversationDetail | null;
  messages: Message[];
  setMessages: (msgs: Message[] | ((prev: Message[]) => Message[])) => void;
  onBack: () => void;
  onInfo: () => void;
  typingUsers: Map<string, TypingUser>;
}

export default function ChatView({ conversation, messages, setMessages, onBack, onInfo, typingUsers }: ChatViewProps) {
  const { user } = useAuth();
  const { send, on, off } = useWebSocket();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isNearBottom, setIsNearBottom] = useState(true);
  const [replyTo, setReplyTo] = useState<Message | null>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    if (isNearBottom) {
      scrollToBottom();
    }
  }, [messages, isNearBottom, scrollToBottom]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container;
      setIsNearBottom(scrollHeight - scrollTop - clientHeight < 80);
    };
    container.addEventListener('scroll', handleScroll);
    return () => container.removeEventListener('scroll', handleScroll);
  }, []);

  // Real-time message handler
  useEffect(() => {
    const handleNewMessage = (data: any) => {
      if (data.conversation_id === conversation?.id) {
        const msg: Message = data.message;
        setMessages((prev: Message[]) => {
          if (prev.some(m => m.id === msg.id)) return prev;
          return [...prev, msg];
        });
      }
    };

    const handleDelivered = (data: any) => {
      if (data.conversation_id === conversation?.id) {
        setMessages((prev: Message[]) =>
          prev.map(m => m.id === data.message_id ? { ...m, status: 'delivered' as const } : m)
        );
      }
    };

    const handleRead = (data: any) => {
      if (data.conversation_id === conversation?.id && user) {
        setMessages((prev: Message[]) =>
          prev.map(m => m.sender_id === user.id ? { ...m, status: 'read' as const } : m)
        );
      }
    };

    const handleReaction = (data: any) => {
      setMessages((prev: Message[]) =>
        prev.map(m => m.id === data.message_id ? { ...m, reaction: data.reaction } : m)
      );
    };

    on('new_message', handleNewMessage);
    on('message_delivered', handleDelivered);
    on('message_read', handleRead);
    on('message_reaction', handleReaction);

    return () => {
      off('new_message', handleNewMessage);
      off('message_delivered', handleDelivered);
      off('message_read', handleRead);
      off('message_reaction', handleReaction);
    };
  }, [conversation?.id, user, on, off, setMessages]);

  // Mark as read when opening conversation
  useEffect(() => {
    if (conversation && user) {
      apiFetch(`/conversations/${conversation.id}/read`, { method: 'POST', body: JSON.stringify({}) }).catch(() => {});
    }
  }, [conversation?.id]);

  const handleSend = async (content: string, replyToId?: string) => {
    if (!conversation) return;
    const tempId = `temp-${Date.now()}`;
    const tempMsg: Message = {
      id: tempId,
      conversation_id: conversation.id,
      sender_id: user!.id,
      sender_name: user!.display_name,
      sender_color: user!.avatar_color,
      content,
      message_type: 'text',
      reply_to_id: replyToId || null,
      reply_to_content: replyTo ? replyTo.content : null,
      reply_to_sender_name: replyTo ? replyTo.sender_name : null,
      status: 'sending',
      reaction: null,
      created_at: new Date().toISOString(),
    };
    setMessages((prev: Message[]) => [...prev, tempMsg]);
    setReplyTo(null);

    try {
      const data = await apiFetch(`/conversations/${conversation.id}/messages`, {
        method: 'POST',
        body: JSON.stringify({ content, reply_to_id: replyToId }),
      });
      setMessages((prev: Message[]) => prev.map(m => m.id === tempId ? data : m));
    } catch {
      setMessages((prev: Message[]) => prev.map(m => m.id === tempId ? { ...m, status: 'sent' as const } : m));
    }
  };

  const handleReact = async (messageId: string) => {
    if (!conversation) return;
    const msg = messages.find(m => m.id === messageId);
    if (!msg) return;
    const newReaction = msg.reaction ? null : '👍';
    setMessages((prev: Message[]) => prev.map(m => m.id === messageId ? { ...m, reaction: newReaction } : m));
    try {
      await apiFetch(`/messages/${messageId}/react`, {
        method: 'POST',
        body: JSON.stringify({ reaction: newReaction }),
      });
    } catch {
      setMessages((prev: Message[]) => prev.map(m => m.id === messageId ? { ...m, reaction: msg.reaction } : m));
    }
  };

  const handleTyping = () => {
    if (conversation) {
      send({ type: 'typing', conversation_id: conversation.id });
    }
  };

  const handleStopTyping = () => {
    if (conversation) {
      send({ type: 'stop_typing', conversation_id: conversation.id });
    }
  };

  if (!conversation || !user) return null;

  const isGroup = conversation.type === 'group';
  const typingText = Array.from(typingUsers.values())
    .filter(t => t.display_name !== user.display_name)
    .map(t => t.display_name)
    .filter((v, i, a) => a.indexOf(v) === i)
    .join(', ');
  const typingDisplay = typingText ? `${typingText} is typing...` : '';

  // Group messages for display
  const renderMessages = () => {
    return messages.map((msg, idx) => {
      const isOwn = msg.sender_id === user.id;
      const prevMsg = idx > 0 ? messages[idx - 1] : null;
      const showSender = isGroup && !isOwn && (!prevMsg || prevMsg.sender_id !== msg.sender_id);
      const isLastInGroup = !messages[idx + 1] || messages[idx + 1].sender_id !== msg.sender_id;

      return (
        <MessageBubble
          key={msg.id}
          message={msg}
          isOwn={isOwn}
          isGroup={isGroup}
          showSender={showSender}
          currentUserId={user.id}
          onReply={setReplyTo}
          onReact={handleReact}
          isLastInGroup={isLastInGroup}
        />
      );
    });
  };

  return (
    <div className="flex-1 flex flex-col h-full min-w-0">
      <ChatHeader
        conversation={conversation}
        currentUserId={user.id}
        onBack={onBack}
        onInfo={onInfo}
        typingText={typingDisplay}
      />

      {/* Messages */}
      <div ref={containerRef} className="flex-1 overflow-y-auto px-4 py-3 bg-signal-bg dark:bg-signal-bg-dark">
        {/* Encryption notice */}
        <div className="flex justify-center mb-4">
          <div className="bg-signal-surface-2/60 dark:bg-gray-800/60 text-signal-text-secondary dark:text-signal-text-secondary-dark text-xs px-3 py-1.5 rounded-full flex items-center gap-1.5">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            Messages are end-to-end encrypted
          </div>
        </div>

        {renderMessages()}
        <div ref={messagesEndRef} />
      </div>

      <ChatInput
        onSend={handleSend}
        onTyping={handleTyping}
        onStopTyping={handleStopTyping}
        replyTo={replyTo}
        onCancelReply={() => setReplyTo(null)}
      />
    </div>
  );
}