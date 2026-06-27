'use client';

export default function EmptyChatView() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center bg-signal-bg dark:bg-signal-bg-dark px-4">
      <svg width="120" height="120" viewBox="0 0 120 120" fill="none" className="mb-6 opacity-20">
        <circle cx="60" cy="60" r="60" fill="currentColor" className="text-signal-text-secondary dark:text-signal-text-secondary-dark" />
        <path d="M40 76V44l40 16-40 16z" fill="white" opacity="0.6" />
      </svg>
      <h2 className="text-xl font-medium text-signal-text dark:text-signal-text-dark mb-2">Signal</h2>
      <p className="text-signal-text-secondary dark:text-signal-text-secondary-dark text-center text-sm max-w-xs">
        Select a conversation from the left panel or start a new chat to begin messaging.
      </p>
      <div className="mt-6 flex items-center gap-2 text-xs text-signal-text-secondary dark:text-signal-text-secondary-dark">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
        End-to-end encrypted
      </div>
    </div>
  );
}