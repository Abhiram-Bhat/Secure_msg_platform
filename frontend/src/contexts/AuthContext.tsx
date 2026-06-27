'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { User } from '@/types';
import { apiFetch } from '@/lib/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isReady: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const savedToken = localStorage.getItem('signal_token');
    const savedUser = localStorage.getItem('signal_user');
    if (savedToken && savedUser) {
      setToken(savedToken);
      try {
        setUser(JSON.parse(savedUser));
      } catch {
        localStorage.removeItem('signal_token');
        localStorage.removeItem('signal_user');
      }
    }
    // Mark as ready AFTER reading from localStorage
    setIsReady(true);
  }, []);

  const login = useCallback((t: string, u: User) => {
    localStorage.setItem('signal_token', t);
    localStorage.setItem('signal_user', JSON.stringify(u));
    setToken(t);
    setUser(u);
    setIsReady(true);
  }, []);

  const logout = useCallback(() => {
    const t = localStorage.getItem('signal_token');
    if (t) {
      apiFetch('/auth/logout', { method: 'POST', body: JSON.stringify({}) }).catch(() => {});
    }
    localStorage.removeItem('signal_token');
    localStorage.removeItem('signal_user');
    setToken(null);
    setUser(null);
  }, []);

  const updateUser = useCallback((u: User) => {
    localStorage.setItem('signal_user', JSON.stringify(u));
    setUser(u);
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, isReady, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}