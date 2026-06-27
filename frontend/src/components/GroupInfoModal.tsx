'use client';

import { useState, useEffect } from 'react';
import { ConversationDetail, User } from '@/types';
import { apiFetch } from '@/lib/api';
import { getInitials } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';

interface GroupInfoModalProps {
  conversationId: string;
  onClose: () => void;
  onUpdate: () => void;
}

export default function GroupInfoModal({ conversationId, onClose, onUpdate }: GroupInfoModalProps) {
  const { user } = useAuth();
  const [conv, setConv] = useState<ConversationDetail | null>(null);
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [newName, setNewName] = useState('');

  useEffect(() => {
    loadConversation();
  }, [conversationId]);

  const loadConversation = async () => {
    try {
      const data = await apiFetch(`/conversations/${conversationId}`);
      setConv(data);
      setNewName(data.name || '');
    } catch {}
  };

  const handleSearch = async (q: string) => {
    setSearch(q);
    if (q.trim().length < 1) { setSearchResults([]); return; }
    try {
      const data = await apiFetch(`/contacts/search?q=${encodeURIComponent(q)}`);
      const memberIds = conv?.members.map(m => m.id) || [];
      setSearchResults(data.filter((u: User) => !memberIds.includes(u.id)));
    } catch {
      setSearchResults([]);
    }
  };

  const addMember = async (userId: string) => {
    setLoading(true);
    try {
      await apiFetch(`/conversations/${conversationId}/members`, { method: 'POST', body: JSON.stringify({ user_id: userId }) });
      loadConversation();
      onUpdate();
      setSearch('');
      setSearchResults([]);
    } catch {}
    setLoading(false);
  };

  const removeMember = async (userId: string) => {
    if (userId === user?.id) return;
    setLoading(true);
    try {
      await apiFetch(`/conversations/${conversationId}/members/${userId}`, { method: 'DELETE' });
      loadConversation();
      onUpdate();
    } catch {}
    setLoading(false);
  };

  const leaveGroup = async () => {
    if (!confirm('Leave this group?')) return;
    try {
      await apiFetch(`/conversations/${conversationId}/leave`, { method: 'DELETE' });
      onClose();
      onUpdate();
    } catch {}
  };

  const saveName = async () => {
    if (!newName.trim()) return;
    try {
      await apiFetch(`/conversations/${conversationId}`, { method: 'PUT', body: JSON.stringify({ name: newName }) });
      setEditingName(false);
      loadConversation();
      onUpdate();
    } catch {}
  };

  if (!conv) return null;

  const isAdmin = conv.members.find(m => m.id === user?.id)?.role === 'admin';
  const isGroup = conv.type === 'group';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div className="bg-signal-surface dark:bg-signal-surface-dark rounded-xl w-full max-w-sm mx-4 shadow-xl animate-fade-in max-h-[80vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-signal-surface-2 dark:border-gray-700 shrink-0">
          <h2 className="text-lg font-medium text-signal-text dark:text-signal-text-dark">{isGroup ? 'Group Info' : 'Contact Info'}</h2>
          <button onClick={onClose} className="text-signal-text-secondary dark:text-signal-text-secondary-dark hover:text-signal-text dark:hover:text-signal-text-dark">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {/* Avatar & Name */}
          <div className="flex flex-col items-center mb-6">
            <div className="w-20 h-20 rounded-full flex items-center justify-center text-white text-2xl font-bold mb-3" style={{ backgroundColor: conv.avatar_color }}>
              {getInitials(isGroup ? (conv.name || 'G') : (conv.members[0]?.display_name || '?'))}
            </div>
            {isGroup ? (
              editingName ? (
                <div className="flex items-center gap-2">
                  <input value={newName} onChange={e => setNewName(e.target.value)} className="px-3 py-1.5 rounded-lg border border-signal-surface-2 dark:border-gray-600 bg-transparent text-signal-text dark:text-signal-text-dark text-sm focus:outline-none focus:border-signal-blue" autoFocus onKeyDown={e => e.key === 'Enter' && saveName()} />
                  <button onClick={saveName} className="text-signal-blue text-sm">Save</button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-medium text-signal-text dark:text-signal-text-dark">{conv.name}</h3>
                  {isAdmin && (
                    <button onClick={() => setEditingName(true)} className="text-signal-text-secondary dark:text-signal-text-secondary-dark hover:text-signal-text dark:hover:text-signal-text-dark">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
                    </button>
                  )}
                </div>
              )
            ) : (
              <h3 className="text-lg font-medium text-signal-text dark:text-signal-text-dark">{conv.members[0]?.display_name}</h3>
            )}
            <p className="text-sm text-signal-text-secondary dark:text-signal-text-secondary-dark mt-1">
              {isGroup ? `${conv.members.length} members` : conv.members[0]?.about}
            </p>
          </div>

          {/* Members */}
          <div className="mb-4">
            <h4 className="text-xs font-medium text-signal-text-secondary dark:text-signal-text-secondary-dark uppercase tracking-wider mb-2 px-1">
              {isGroup ? 'Members' : 'Contact'}
            </h4>
            <div className="space-y-0.5">
              {conv.members.map(m => (
                <div key={m.id} className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-signal-bg dark:hover:bg-signal-bg-dark">
                  <div className="relative">
                    <div className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{ backgroundColor: m.avatar_color }}>
                      {getInitials(m.display_name)}
                    </div>
                    {m.online && (
                      <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-signal-green rounded-full border-2 border-signal-surface dark:border-signal-surface-dark" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-signal-text dark:text-signal-text-dark truncate">
                      {m.display_name} {m.id === user?.id && <span className="text-signal-text-secondary dark:text-signal-text-secondary-dark">(You)</span>}
                    </div>
                    <div className="text-xs text-signal-text-secondary dark:text-signal-text-secondary-dark">
                      {m.role === 'admin' ? 'Admin' : (m.online ? 'Online' : 'Offline')}
                    </div>
                  </div>
                  {isGroup && isAdmin && m.id !== user?.id && (
                    <button onClick={() => removeMember(m.id)} className="text-signal-text-secondary dark:text-signal-text-secondary-dark hover:text-red-500 transition-colors shrink-0">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Add member (group only, admin only) */}
          {isGroup && isAdmin && (
            <div className="mb-4">
              <h4 className="text-xs font-medium text-signal-text-secondary dark:text-signal-text-secondary-dark uppercase tracking-wider mb-2 px-1">Add Member</h4>
              <input
                type="text"
                value={search}
                onChange={e => handleSearch(e.target.value)}
                placeholder="Search users..."
                className="w-full px-3 py-2 rounded-lg border border-signal-surface-2 dark:border-gray-600 bg-transparent text-signal-text dark:text-signal-text-dark text-sm focus:outline-none focus:border-signal-blue mb-2"
              />
              {searchResults.map(u => (
                <button key={u.id} onClick={() => addMember(u.id)} className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-signal-bg dark:hover:bg-signal-bg-dark transition-colors text-left">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{ backgroundColor: u.avatar_color }}>
                    {getInitials(u.display_name)}
                  </div>
                  <span className="text-sm text-signal-text dark:text-signal-text-dark">{u.display_name}</span>
                </button>
              ))}
            </div>
          )}

          {/* Placeholder sections */}
          <div className="space-y-1 mb-4">
            {['Disappearing messages', 'Notifications', 'Linked devices'].map(item => (
              <div key={item} className="flex items-center justify-between px-3 py-3 rounded-lg hover:bg-signal-bg dark:hover:bg-signal-bg-dark cursor-pointer">
                <span className="text-sm text-signal-text dark:text-signal-text-dark">{item}</span>
                <span className="text-xs text-signal-text-secondary dark:text-signal-text-secondary-dark">Coming Soon</span>
              </div>
            ))}
          </div>
        </div>

        {/* Leave group button */}
        {isGroup && (
          <div className="px-5 py-4 border-t border-signal-surface-2 dark:border-gray-700 shrink-0">
            <button
              onClick={leaveGroup}
              className="w-full py-2.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 text-sm font-medium transition-colors"
            >
              Leave Group
            </button>
          </div>
        )}
      </div>
    </div>
  );
}