'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, AuthProvider } from '@/contexts/AuthContext';
import { useWebSocket, WebSocketProvider } from '@/contexts/WebSocketContext';
import { apiFetch, ApiError } from '@/lib/api';
import { Conversation, ConversationDetail, Message, TypingUser } from '@/types';
import Sidebar from '@/components/Sidebar';
import ChatView from '@/components/ChatView';
import EmptyChatView from '@/components/EmptyChatView';
import NewChatModal from '@/components/NewChatModal';
import GroupInfoModal from '@/components/GroupInfoModal';
import SettingsPanel from '@/components/SettingsPanel';

function ChatContent() {
  const router = useRouter();
  const { user, token, isReady, logout } = useAuth();
  const { connected, on, off } = useWebSocket();

  // ALL hooks must be declared here, before any conditional returns
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [convDetail, setConvDetail] = useState<ConversationDetail | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [typingUsers, setTypingUsers] = useState<Map<string, TypingUser>>(new Map());
  const [showNewChat, setShowNewChat] = useState(false);
  const [showGroupInfo, setShowGroupInfo] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showMobileChat, setShowMobileChat] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadConversations = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch('/conversations');
      setConversations(data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        logout();
      } else {
        setError('Failed to load conversations.');
      }
    } finally {
      setLoading(false);
    }
  }, [token, logout]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (isReady && !token && !user) {
      router.replace('/login');
    }
  }, [isReady, token, user, router]);

  useEffect(() => {
    if (!selectedConvId) {
      setConvDetail(null);
      setMessages([]);
      return;
    }

    let cancelled = false;

    const loadDetail = async () => {
      try {
        const data = await apiFetch(`/conversations/${selectedConvId}`);
        if (!cancelled) setConvDetail(data);
      } catch {}
    };

    const loadMessages = async () => {
      try {
        const data = await apiFetch(`/conversations/${selectedConvId}/messages`);
        if (!cancelled) setMessages(data);
      } catch {}
    };

    loadDetail();
    loadMessages();
    setTypingUsers(new Map());

    return () => { cancelled = true; };
  }, [selectedConvId]);

  useEffect(() => {
    if (!user) return;

    const handleNewMessage = (data: any) => {
      setConversations(prev => {
        const updated = prev.map(c => {
          if (c.id === data.conversation_id) {
            return {
              ...c,
              last_message: data.message.content?.slice(0, 60),
              last_message_sender_id: data.message.sender_id,
              last_message_at: data.message.created_at,
              unread_count: c.id === selectedConvId ? 0 : (c.unread_count || 0) + 1,
            };
          }
          return c;
        });
        const updatedConv = updated.find(c => c.id === data.conversation_id);
        if (updatedConv) {
          return [updatedConv, ...updated.filter(c => c.id !== data.conversation_id)];
        }
        return updated;
      });
    };

    const handleRead = (data: any) => {
      if (data.conversation_id === selectedConvId) {
        setConversations(prev => prev.map(c =>
          c.id === data.conversation_id ? { ...c, unread_count: 0 } : c
        ));
      }
    };

    const handleTyping = (data: any) => {
      if (data.conversation_id !== selectedConvId) return;
      if (data.user_id === user.id) return;

      setTypingUsers(prev => {
        const next = new Map(prev);
        const existing = next.get(data.user_id);
        if (existing) clearTimeout(existing.timer);
        next.set(data.user_id, {
          user_id: data.user_id,
          display_name: data.display_name,
          timer: setTimeout(() => {
            setTypingUsers(p => { const n = new Map(p); n.delete(data.user_id); return n; });
          }, 3000),
        });
        return next;
      });
    };

    const handleStopTyping = (data: any) => {
      if (data.conversation_id !== selectedConvId) return;
      setTypingUsers(prev => {
        const next = new Map(prev);
        const existing = next.get(data.user_id);
        if (existing) clearTimeout(existing.timer);
        next.delete(data.user_id);
        return next;
      });
    };

    const handleUserOnline = (data: any) => {
      setConversations(prev => prev.map(c =>
        c.type === 'direct' ? { ...c, online: true } : c
      ));
      setConvDetail(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          members: prev.members.map(m => m.id === data.user_id ? { ...m, online: true } : m),
        };
      });
    };

    const handleUserOffline = (data: any) => {
      setConversations(prev => prev.map(c =>
        c.type === 'direct' ? { ...c, online: false } : c
      ));
      setConvDetail(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          members: prev.members.map(m => m.id === data.user_id ? { ...m, online: false } : m),
        };
      });
    };

    on('new_message', handleNewMessage);
    on('message_read', handleRead);
    on('typing', handleTyping);
    on('stop_typing', handleStopTyping);
    on('user_online', handleUserOnline);
    on('user_offline', handleUserOffline);

    return () => {
      off('new_message', handleNewMessage);
      off('message_read', handleRead);
      off('typing', handleTyping);
      off('stop_typing', handleStopTyping);
      off('user_online', handleUserOnline);
      off('user_offline', handleUserOffline);
    };
  }, [selectedConvId, user, on, off]);

  const handleSelectConversation = (id: string) => {
    setSelectedConvId(id);
    setShowMobileChat(true);
  };

  const handleBack = () => {
    setShowMobileChat(false);
  };

  const handleNewConv = (convId: string) => {
    setShowNewChat(false);
    setSelectedConvId(convId);
    setShowMobileChat(true);
    loadConversations();
  };

  // === CONDITIONAL RETURNS ONLY HERE, AFTER ALL HOOKS ===

  if (!isReady) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-2 border-signal-blue border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user || !token) {
    return null;
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <div className={`${showMobileChat ? 'hidden sm:flex' : 'flex'} flex-col w-full sm:w-auto`}>
        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-signal-blue border-t-transparent rounded-full animate-spin" />
          </div>
        ) : error ? (
          <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
            <p className="text-signal-text-secondary dark:text-signal-text-secondary-dark text-sm mb-3">{error}</p>
            <button onClick={loadConversations} className="text-signal-blue text-sm hover:underline">Try again</button>
          </div>
        ) : (
          <Sidebar
            conversations={conversations}
            currentUserId={user.id}
            selectedId={selectedConvId}
            onSelect={handleSelectConversation}
            onNewChat={() => setShowNewChat(true)}
            onSettings={() => setShowSettings(true)}
            user={user}
          />
        )}
      </div>

      <div className={`${!showMobileChat ? 'hidden sm:flex' : 'flex'} flex-col flex-1 min-w-0`}>
        {selectedConvId && convDetail ? (
          <ChatView
            conversation={convDetail}
            messages={messages}
            setMessages={setMessages}
            onBack={handleBack}
            onInfo={() => setShowGroupInfo(true)}
            typingUsers={typingUsers}
          />
        ) : (
          <EmptyChatView />
        )}
      </div>

      {showNewChat && (
        <NewChatModal
          onClose={() => setShowNewChat(false)}
          onDirectCreated={handleNewConv}
          onGroupCreated={handleNewConv}
        />
      )}

      {showGroupInfo && selectedConvId && (
        <GroupInfoModal
          conversationId={selectedConvId}
          onClose={() => setShowGroupInfo(false)}
          onUpdate={loadConversations}
        />
      )}

      {showSettings && (
        <SettingsPanel onClose={() => setShowSettings(false)} />
      )}

      {!connected && (
        <div className="fixed top-2 left-1/2 -translate-x-1/2 bg-yellow-500 text-white text-xs px-3 py-1.5 rounded-full shadow-lg z-50 flex items-center gap-1.5">
          <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
          Reconnecting...
        </div>
      )}
    </div>
  );
}

export default function ChatPage() {
  return (
    <AuthProvider>
      <WebSocketProvider>
        <ChatContent />
      </WebSocketProvider>
    </AuthProvider>
  );
}