import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import type { AuthUser, StudentContextData } from '@/types';

interface AuthContextValue {
  user: AuthUser | null;
  context: StudentContextData | null;
  unreadCount: number;
  loading: boolean;
  refreshAuth: () => Promise<void>;
  setAuthState: (user: AuthUser | null, context: StudentContextData | null) => void;
  setUnreadCount: React.Dispatch<React.SetStateAction<number>>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [context, setContext] = useState<StudentContextData | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await apiFetch<{
        user: AuthUser;
        context: StudentContextData;
        unreadNotifications: number;
      }>('/api/auth/me');
      setUser(res.user);
      setContext(res.context);
      setUnreadCount(res.unreadNotifications || 0);
    } catch {
      setUser(null);
      setContext(null);
      setUnreadCount(0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const setAuthState = useCallback((u: AuthUser | null, c: StudentContextData | null) => {
    setUser(u);
    setContext(c);
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setUser(null);
    setContext(null);
    setUnreadCount(0);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, context, unreadCount, loading, refreshAuth, setAuthState, setUnreadCount, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
