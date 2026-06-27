'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { getInitials } from '@/lib/utils';

interface SettingsPanelProps {
  onClose: () => void;
}

export default function SettingsPanel({ onClose }: SettingsPanelProps) {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.replace('/login');
  };

  if (!user) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50" onClick={onClose}>
      <div className="bg-signal-surface dark:bg-signal-surface-dark rounded-t-2xl sm:rounded-xl w-full max-w-sm mx-0 sm:mx-4 shadow-xl animate-fade-in max-h-[85vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-signal-surface-2 dark:border-gray-700 shrink-0">
          <h2 className="text-lg font-medium text-signal-text dark:text-signal-text-dark">Settings</h2>
          <button onClick={onClose} className="text-signal-text-secondary dark:text-signal-text-secondary-dark hover:text-signal-text dark:hover:text-signal-text-dark">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {/* Profile */}
          <div className="flex items-center gap-4 px-5 py-4 border-b border-signal-surface-2 dark:border-gray-700">
            <div className="w-16 h-16 rounded-full flex items-center justify-center text-white text-xl font-bold shrink-0" style={{ backgroundColor: user.avatar_color }}>
              {getInitials(user.display_name)}
            </div>
            <div className="min-w-0">
              <div className="font-medium text-signal-text dark:text-signal-text-dark">{user.display_name}</div>
              <div className="text-sm text-signal-text-secondary dark:text-signal-text-secondary-dark">{user.phone_number}</div>
              <div className="text-xs text-signal-text-secondary dark:text-signal-text-secondary-dark truncate mt-0.5">{user.about}</div>
            </div>
          </div>

          {/* Placeholder settings */}
          <div className="py-2">
            {[
              { icon: '🔔', label: 'Notifications', desc: 'Coming Soon' },
              { icon: '🔒', label: 'Privacy', desc: 'Coming Soon' },
              { icon: '🎨', label: 'Appearance', desc: 'Coming Soon' },
              { icon: '💾', label: 'Storage and Data', desc: 'Coming Soon' },
              { icon: '📱', label: 'Linked Devices', desc: 'Coming Soon' },
              { icon: '📞', label: 'Voice & Video Calls', desc: 'Coming Soon' },
              { icon: '📖', label: 'Help', desc: 'Coming Soon' },
            ].map(item => (
              <button key={item.label} className="w-full flex items-center justify-between px-5 py-3.5 hover:bg-signal-bg dark:hover:bg-signal-bg-dark transition-colors text-left">
                <div className="flex items-center gap-3">
                  <span className="text-lg">{item.icon}</span>
                  <span className="text-sm text-signal-text dark:text-signal-text-dark">{item.label}</span>
                </div>
                <span className="text-xs text-signal-text-secondary dark:text-signal-text-secondary-dark">{item.desc}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="px-5 py-4 border-t border-signal-surface-2 dark:border-gray-700 shrink-0">
          <button onClick={handleLogout} className="w-full py-2.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 text-sm font-medium transition-colors">
            Log Out
          </button>
        </div>
      </div>
    </div>
  );
}