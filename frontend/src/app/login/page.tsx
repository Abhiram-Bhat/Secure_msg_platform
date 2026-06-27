'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';

type Step = 'phone' | 'otp' | 'profile';

export default function LoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('phone');
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [avatarColor, setAvatarColor] = useState('#3B82F6');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const colors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#F97316'];

  const handlePhoneSubmit = async () => {
    if (!phone.trim()) { setError('Please enter a phone number'); return; }
    setError('');
    setLoading(true);
    try {
      if (mode === 'register') {
        await apiFetch('/auth/register', { method: 'POST', body: JSON.stringify({ phone_number: phone }) }, false);
      } else {
        await apiFetch('/auth/login', { method: 'POST', body: JSON.stringify({ phone_number: phone }) }, false);
      }
      setStep('otp');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOTPSubmit = async () => {
    if (otp !== '123456') { setError('Invalid OTP. Use 123456'); return; }
    setError('');
    setLoading(true);
    try {
      if (mode === 'register') {
        setStep('profile');
        setLoading(false);
        return;
      }
      const data = await apiFetch('/auth/verify-login', { method: 'POST', body: JSON.stringify({ phone_number: phone, otp }) }, false);
      localStorage.setItem('signal_token', data.token);
      localStorage.setItem('signal_user', JSON.stringify(data.user));
      router.replace('/chat');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleProfileSubmit = async () => {
    if (!displayName.trim()) { setError('Please enter a display name'); return; }
    setError('');
    setLoading(true);
    try {
      const data = await apiFetch('/auth/verify-register', {
        method: 'POST',
        body: JSON.stringify({ phone_number: phone, otp, display_name: displayName, username: username || null, avatar_color: avatarColor }),
      }, false);
      localStorage.setItem('signal_token', data.token);
      localStorage.setItem('signal_user', JSON.stringify(data.user));
      router.replace('/chat');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-signal-surface dark:bg-signal-surface-dark flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-10">
          <svg width="64" height="64" viewBox="0 0 64 64" fill="none" className="mb-4">
            <circle cx="32" cy="32" r="32" fill="#1D74E5"/>
            <path d="M22 44V20l20 12-20 12z" fill="white"/>
          </svg>
          <h1 className="text-2xl font-semibold text-signal-text dark:text-signal-text-dark">Signal</h1>
        </div>

        <div className="bg-white dark:bg-signal-surface-dark rounded-xl p-6 shadow-sm border border-signal-surface-2 dark:border-gray-700">
          {step === 'phone' && (
            <div className="animate-fade-in">
              <h2 className="text-lg font-medium text-signal-text dark:text-signal-text-dark mb-1">Enter your phone number</h2>
              <p className="text-sm text-signal-text-secondary dark:text-signal-text-secondary-dark mb-6">We will send you a verification code</p>
              <div className="flex gap-2 mb-4">
                <button
                  onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
                  className="text-xs text-signal-blue hover:underline"
                >
                  {mode === 'login' ? 'Need an account? Register' : 'Have an account? Login'}
                </button>
              </div>
              <input
                type="tel"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="+1 (555) 000-0000"
                className="w-full px-4 py-3 rounded-lg border border-signal-surface-2 dark:border-gray-600 bg-transparent text-signal-text dark:text-signal-text-dark focus:outline-none focus:border-signal-blue text-base"
                onKeyDown={e => e.key === 'Enter' && handlePhoneSubmit()}
              />
              {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
              <button
                onClick={handlePhoneSubmit}
                disabled={loading}
                className="w-full mt-4 bg-signal-blue hover:bg-blue-600 disabled:opacity-50 text-white font-medium py-3 rounded-lg transition-colors"
              >
                {loading ? 'Sending...' : 'Next'}
              </button>
              {mode === 'login' && (
                <p className="text-xs text-signal-text-secondary dark:text-signal-text-secondary-dark mt-4 text-center">
                  Demo: use phone +1234567001 through +1234567006
                </p>
              )}
            </div>
          )}

          {step === 'otp' && (
            <div className="animate-fade-in">
              <h2 className="text-lg font-medium text-signal-text dark:text-signal-text-dark mb-1">Enter verification code</h2>
              <p className="text-sm text-signal-text-secondary dark:text-signal-text-secondary-dark mb-6">
                Sent to {phone}
              </p>
              <input
                type="text"
                value={otp}
                onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="w-full px-4 py-3 rounded-lg border border-signal-surface-2 dark:border-gray-600 bg-transparent text-signal-text dark:text-signal-text-dark focus:outline-none focus:border-signal-blue text-center text-2xl tracking-[0.5em] font-mono"
                onKeyDown={e => e.key === 'Enter' && handleOTPSubmit()}
                autoFocus
              />
              {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
              <button
                onClick={handleOTPSubmit}
                disabled={loading || otp.length < 6}
                className="w-full mt-4 bg-signal-blue hover:bg-blue-600 disabled:opacity-50 text-white font-medium py-3 rounded-lg transition-colors"
              >
                {loading ? 'Verifying...' : 'Verify'}
              </button>
              <p className="text-xs text-signal-text-secondary dark:text-signal-text-secondary-dark mt-4 text-center">
                Demo OTP: 123456
              </p>
            </div>
          )}

          {step === 'profile' && (
            <div className="animate-fade-in">
              <h2 className="text-lg font-medium text-signal-text dark:text-signal-text-dark mb-1">Set up your profile</h2>
              <p className="text-sm text-signal-text-secondary dark:text-signal-text-secondary-dark mb-6">
                Choose a name and avatar color
              </p>
              <div className="flex justify-center mb-4">
                <div
                  className="w-20 h-20 rounded-full flex items-center justify-center text-white text-2xl font-bold transition-colors"
                  style={{ backgroundColor: avatarColor }}
                >
                  {displayName ? displayName[0].toUpperCase() : '?'}
                </div>
              </div>
              <div className="flex flex-wrap gap-2 justify-center mb-4">
                {colors.map(c => (
                  <button
                    key={c}
                    onClick={() => setAvatarColor(c)}
                    className={`w-8 h-8 rounded-full transition-transform ${avatarColor === c ? 'ring-2 ring-offset-2 ring-signal-blue dark:ring-offset-signal-surface-dark scale-110' : 'hover:scale-105'}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <input
                type="text"
                value={displayName}
                onChange={e => setDisplayName(e.target.value)}
                placeholder="Display name"
                className="w-full px-4 py-3 rounded-lg border border-signal-surface-2 dark:border-gray-600 bg-transparent text-signal-text dark:text-signal-text-dark focus:outline-none focus:border-signal-blue mb-3"
              />
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                placeholder="Username (optional)"
                className="w-full px-4 py-3 rounded-lg border border-signal-surface-2 dark:border-gray-600 bg-transparent text-signal-text dark:text-signal-text-dark focus:outline-none focus:border-signal-blue mb-3"
              />
              {error && <p className="text-red-500 text-sm mb-2">{error}</p>}
              <button
                onClick={handleProfileSubmit}
                disabled={loading || !displayName.trim()}
                className="w-full bg-signal-blue hover:bg-blue-600 disabled:opacity-50 text-white font-medium py-3 rounded-lg transition-colors"
              >
                {loading ? 'Creating account...' : 'Complete Setup'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}