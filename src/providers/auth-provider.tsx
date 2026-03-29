import { useRouter } from 'expo-router';
import React, { createContext, ReactNode, useEffect, useState } from 'react';

import { api } from '@/lib/api';
import { authStorage } from '@/lib/storage';
import type { AuthContextValue, AuthResponse, LoginPayload, RegisterPayload, SafeUser } from '@/types/sharebite';

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<SafeUser | null>(null);

  const refreshSession = async (nextToken?: string | null) => {
    const activeToken = nextToken ?? token;
    if (!activeToken) {
      setUser(null);
      return;
    }

    setUser(await api.get<SafeUser>('/auth/me', activeToken));
  };

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const savedToken = await authStorage.get();
        if (savedToken) {
          setToken(savedToken);
          await refreshSession(savedToken);
        }
      } catch {
        await authStorage.clear();
        setToken(null);
        setUser(null);
      } finally {
        setIsBootstrapping(false);
      }
    };

    void bootstrap();
  }, []);

  const login = async (payload: LoginPayload) => {
    const response = await api.post<AuthResponse>('/auth/login', payload);
    await authStorage.set(response.token);
    setToken(response.token);
    setUser(response.user);
  };

  const register = async (payload: RegisterPayload) => {
    await api.post('/auth/register', payload);
  };

  const logout = async () => {
    await authStorage.clear();
    setToken(null);
    setUser(null);
    router.replace('/login');
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated: Boolean(token && user),
        isBootstrapping,
        login,
        logout,
        refreshSession: () => refreshSession(),
        register,
        token,
        user,
      }}>
      {children}
    </AuthContext.Provider>
  );
}
