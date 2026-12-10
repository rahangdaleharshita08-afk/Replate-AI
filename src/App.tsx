import React, { useEffect } from 'react';
import { AuthProvider } from '@/context/AuthContext';
import { ToastProvider } from '@/context/ToastContext';
import { ApiModeProvider, useApiMode } from '@/context/ApiModeContext';
import { ToastContainer } from '@/components/ui';
import { AppRouter } from '@/routes/AppRouter';
import { registerMockFallbackListener } from '@/services/serviceRunner';

const ApiModeBridge: React.FC = () => {
  const { setMode } = useApiMode();
  useEffect(() => {
    registerMockFallbackListener(() => {
      setMode('mock_fallback');
    });
  }, [setMode]);
  return null;
};

export const App: React.FC = () => {
  return (
    <ApiModeProvider>
      <ToastProvider>
        <AuthProvider>
          <ApiModeBridge />
          <AppRouter />
          <ToastContainer />
        </AuthProvider>
      </ToastProvider>
    </ApiModeProvider>
  );
};

export default App;
