import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AuthResponse, LoginRequest, RegisterRequest, User } from '@/types';
import { storage } from '@/utils/storage';
import { subscribeUnauthorized } from '@/api/axiosClient';
import { authService } from '@/services/authService';

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  sessionMessage: string | null;
  clearSessionMessage: () => void;
  login: (payload: LoginRequest) => Promise<AuthResponse>;
  register: (payload: RegisterRequest) => Promise<AuthResponse>;
  logout: () => void;
  updateCurrentUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [sessionMessage, setSessionMessage] = useState<string | null>(null);

  useEffect(() => {
    const tokens = storage.getTokens();
    const savedUser = storage.getUser();
    if (tokens && savedUser && !storage.isTokenExpired(tokens)) {
      setUser(savedUser);
    } else if (tokens || savedUser) {
      storage.clearSession();
      setSessionMessage('Your previous session expired. Please sign in again.');
    }
    setIsInitializing(false);

    const unsubscribe = subscribeUnauthorized((reason) => {
      setUser(null);
      setSessionMessage(
        reason === 'expired'
          ? 'Your session token expired. Please sign in again.'
          : 'Authentication required. Please sign in again.'
      );
    });

    return unsubscribe;
  }, []);

  const login = useCallback(async (payload: LoginRequest): Promise<AuthResponse> => {
    const response = await authService.login(payload);
    storage.setTokens(response.tokens);
    storage.setUser(response.user);
    setUser(response.user);
    setSessionMessage(null);
    return response;
  }, []);

  const register = useCallback(async (payload: RegisterRequest): Promise<AuthResponse> => {
    const response = await authService.register(payload);
    storage.setTokens(response.tokens);
    storage.setUser(response.user);
    setUser(response.user);
    setSessionMessage(null);
    return response;
  }, []);

  const logout = useCallback(() => {
    storage.clearSession();
    setUser(null);
  }, []);

  const updateCurrentUser = useCallback((updated: User) => {
    storage.setUser(updated);
    setUser(updated);
  }, []);

  const clearSessionMessage = useCallback(() => {
    setSessionMessage(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isInitializing,
        sessionMessage,
        clearSessionMessage,
        login,
        register,
        logout,
        updateCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
