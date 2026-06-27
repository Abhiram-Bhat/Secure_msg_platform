'use client';

import { useState } from 'react';
import { User } from '@/types';
import { apiFetch } from '@/lib/api';
import { getInitials } from '@/lib/utils';

interface NewChatModalProps {
  onClose: () => void;
  onDirectCreated: (convId: string) => void;
  onGroupCreated: (convId: string) => void;
}

export default function NewChatModal({ onClose, onDirectCreated, onGroupCreated }: NewChatModalProps) {
  const [tab, setTab] = useState<'direct' | 'group'>('direct');
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<User[]>([]);
  const [contacts, setContacts] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupColor, setGroupColor] = useState('#3B82F6');
  const [selectedMembers, setSelectedMembers] = useState<User[]>([]);
  const [step, setStep] = useState<'search' | 'details'>('search');

  const colors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#F97316'];

  const loadContacts = async () => {
    try {
      const data = await apiFetch('/contacts');
      setContacts(data.map((c: any) => c.contact_user));
    } catch {}
  };

  const handleSearch = async (q: string) => {
    setSearch(q);
    if (q.trim().length < 1) { setResults([]); return; }
    setLoading(true);
    try {
      const data = await apiFetch(`/contacts/search?q=${encodeURIComponent(q)}`);
      setResults(data);
    } catch {
      setResults([]);
    }
    setLoading(false);
  };

  const startDirect = async (userId: string) => {
    setLoading(true);
    try {
      const data = await apiFetch(`/conversations/direct?other_user_id=${userId}`, { method: 'POST', body: JSON.stringify({}) });
      onDirectCreated(data.id);
    } catch {}
    setLoading(false);
  };

  const toggleMember = (u: User) => {
    setSelectedMembers(prev => {
      if (prev.find(m => m.id === u.id)) return prev.filter(m => m.id !== u.id);
      return [...prev, u];
    });
  };

  const createGroup = async () => {
    if (!groupName.trim() || selectedMembers.length === 0) return;
    setLoading(true);
    try {
      const data = await apiFetch('/conversations/group', {
        method: 'POST',
        body: JSON.stringify({
          name: groupName,
          member_ids: selectedMembers.map(m => m.id),
          avatar_color: groupColor,
        }),
      });
      onGroupCreated(data.id);
    } catch {}
    setLoading(false);
  };

  // Load contacts on mount
  useState(() => { loadContacts(); });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div className="bg-signal-surface dark:bg-signal-surface-dark rounded-xl w-full max-w-md mx-4 shadow-xl animate-fade-in" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-signal-surface-2 dark:border-gray-700">
          <h2 className="text-lg font-medium text-signal-text dark:text-signal-text-dark">New Chat</h2>
          <button onClick={onClose} className="text-signal-text-secondary dark:text-signal-text-secondary-dark hover:text-signal-text dark:hover:text-signal-text-dark">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-signal-surface-2 dark:border-gray-700">
          <button
            onClick={() => { setTab('direct'); setStep('search'); }}
            className={`flex-1 py-3 text-sm font-medium text-center transition-colors ${
              tab === 'direct' ? 'text-signal-blue border-b-2 border-signal-blue' : 'text-signal-text-secondary dark:text-signal-text-secondary-dark'
            }`}
          >
            Direct Message
          </button>
          <button
            onClick={() => { setTab('group'); setStep('search'); }}
            className={`flex-1 py-3 text-sm font-medium text-center transition-colors ${
              tab === 'group' ? 'text-signal-blue border-b-2 border-signal-blue' : 'text-signal-text-secondary dark:text-signal-text-secondary-dark'
            }`}
          >
            Group
          </button>
        </div>

        {tab === 'direct' ? (
          <div className="p-4">
            <input
              type="text"
              value={search}
              onChange={e => handleSearch(e.target.value)}
              placeholder="Search by name or phone number"
              className="w-full px-4 py-2.5 rounded-lg border border-signal-surface-2 dark:border-gray-600 bg-transparent text-signal-text dark:text-signal-text-dark text-sm focus:outline-none focus:border-signal-blue mb-3"
              autoFocus
            />
            <div className="max-h-64 overflow-y-auto">
              {search ? (
                results.length > 0 ? results.map(u => (
                  <button key={u.id} onClick={() => startDirect(u.id)} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-signal-bg dark:hover:bg-signal-bg-dark transition-colors text-left">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0" style={{ backgroundColor: u.avatar_color }}>
                      {getInitials(u.display_name)}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-signal-text dark:text-signal-text-dark truncate">{u.display_name}</div>
                      <div className="text-xs text-signal-text-secondary dark:text-signal-text-secondary-dark truncate">{u.phone_number}</div>
                    </div>
                  </button>
                )) : (
                  <p className="text-sm text-signal-text-secondary dark:text-signal-text-secondary-dark text-center py-4">No users found</p>
                )
              ) : (
                contacts.length > 0 ? contacts.map(u => (
                  <button key={u.id} onClick={() => startDirect(u.id)} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-signal-bg dark:hover:bg-signal-bg-dark transition-colors text-left">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0" style={{ backgroundColor: u.avatar_color }}>
                      {getInitials(u.display_name)}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-signal-text dark:text-signal-text-dark truncate">{u.display_name}</div>
                      <div className="text-xs text-signal-text-secondary dark:text-signal-text-secondary-dark truncate">{u.about}</div>
                    </div>
                  </button>
                )) : (
                  <p className="text-sm text-signal-text-secondary dark:text-signal-text-secondary-dark text-center py-4">No contacts yet. Search for users above.</p>
                )
              )}
            </div>
          </div>
        ) : (
          <div className="p-4">
            {step === 'search' ? (
              <>
                <input
                  type="text"
                  value={search}
                  onChange={e => handleSearch(e.target.value)}
                  placeholder="Add members"
                  className="w-full px-4 py-2.5 rounded-lg border border-signal-surface-2 dark:border-gray-600 bg-transparent text-signal-text dark:text-signal-text-dark text-sm focus:outline-none focus:border-signal-blue mb-3"
                  autoFocus
                />
                {selectedMembers.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {selectedMembers.map(m => (
                      <span key={m.id} className="flex items-center gap-1 bg-signal-blue/10 dark:bg-signal-blue/20 text-signal-blue text-xs px-2.5 py-1 rounded-full">
                        {m.display_name}
                        <button onClick={() => toggleMember(m)} className="hover:text-red-500">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="max-h-48 overflow-y-auto mb-3">
                  {results.filter(u => !selectedMembers.find(m => m.id === u.id)).map(u => (
                    <button key={u.id} onClick={() => toggleMember(u)} className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-signal-bg dark:hover:bg-signal-bg-dark transition-colors text-left">
                      <div className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0" style={{ backgroundColor: u.avatar_color }}>
                        {getInitials(u.display_name)}
                      </div>
                      <span className="text-sm text-signal-text dark:text-signal-text-dark">{u.display_name}</span>
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => setStep('details')}
                  disabled={selectedMembers.length === 0}
                  className="w-full bg-signal-blue hover:bg-blue-600 disabled:opacity-40 text-white font-medium py-2.5 rounded-lg text-sm transition-colors"
                >
                  Next ({selectedMembers.length} selected)
                </button>
              </>
            ) : (
              <>
                <div className="flex justify-center mb-4">
                  <div className="w-20 h-20 rounded-full flex items-center justify-center text-white text-2xl font-bold" style={{ backgroundColor: groupColor }}>
                    {groupName ? groupName[0].toUpperCase() : '?'}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 justify-center mb-4">
                  {colors.map(c => (
                    <button key={c} onClick={() => setGroupColor(c)} className={`w-7 h-7 rounded-full transition-transform ${groupColor === c ? 'ring-2 ring-offset-2 ring-signal-blue dark:ring-offset-signal-surface-dark scale-110' : 'hover:scale-105'}`} style={{ backgroundColor: c }} />
                  ))}
                </div>
                <input
                  type="text"
                  value={groupName}
                  onChange={e => setGroupName(e.target.value)}
                  placeholder="Group name"
                  className="w-full px-4 py-2.5 rounded-lg border border-signal-surface-2 dark:border-gray-600 bg-transparent text-signal-text dark:text-signal-text-dark text-sm focus:outline-none focus:border-signal-blue mb-4"
                  autoFocus
                />
                <div className="flex gap-2">
                  <button onClick={() => setStep('search')} className="flex-1 py-2.5 rounded-lg border border-signal-surface-2 dark:border-gray-600 text-signal-text-secondary dark:text-signal-text-secondary-dark text-sm hover:bg-signal-bg dark:hover:bg-signal-bg-dark transition-colors">
                    Back
                  </button>
                  <button onClick={createGroup} disabled={!groupName.trim() || loading} className="flex-1 bg-signal-blue hover:bg-blue-600 disabled:opacity-40 text-white font-medium py-2.5 rounded-lg text-sm transition-colors">
                    {loading ? 'Creating...' : 'Create Group'}
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}