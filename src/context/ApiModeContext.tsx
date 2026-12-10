import React, { createContext, useCallback, useContext, useState } from 'react';
import { API_BASE_URL, USE_MOCK_API } from '@/api/axiosClient';

export type ApiConnectionMode = 'mock_configured' | 'mock_fallback' | 'live_api';

interface ApiModeContextValue {
  mode: ApiConnectionMode;
  isMockActive: boolean;
  apiBaseUrl: string;
  setMode: (mode: ApiConnectionMode) => void;
}

const ApiModeContext = createContext<ApiModeContextValue | undefined>(undefined);

export const ApiModeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setModeState] = useState<ApiConnectionMode>(
    USE_MOCK_API ? 'mock_configured' : 'live_api'
  );

  const setMode = useCallback((next: ApiConnectionMode) => {
    setModeState(next);
  }, []);

  return (
    <ApiModeContext.Provider
      value={{
        mode,
        isMockActive: mode !== 'live_api',
        apiBaseUrl: API_BASE_URL,
        setMode,
      }}
    >
      {children}
    </ApiModeContext.Provider>
  );
};

export function useApiMode(): ApiModeContextValue {
  const ctx = useContext(ApiModeContext);
  if (!ctx) throw new Error('useApiMode must be used within ApiModeProvider');
  return ctx;
}
