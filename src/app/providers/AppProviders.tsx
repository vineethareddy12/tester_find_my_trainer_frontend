import React, { useEffect } from 'react';
import { CssBaseline, StyledEngineProvider, ThemeProvider } from '@mui/material';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastNotification } from '../../shared/components/ToastNotification';
import { authService } from '../../shared/services/authService';
import { useAuthStore } from '../../shared/stores/authStore';
import { muiTheme } from '../../shared/theme/muiTheme';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 0,
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
    },
  },
});

const AuthInitializer: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isInitialized = useAuthStore((s) => s.isInitialized);
  const setSession = useAuthStore((s) => s.setSession);
  const markInitialized = useAuthStore((s) => s.markInitialized);

  useEffect(() => {
    if (isInitialized) return;
    authService
      .refresh()
      .then((res) => setSession(res.user, res.accessToken))
      .catch(() => markInitialized());
  }, [isInitialized, setSession, markInitialized]);

  return <>{children}</>;
};

export const AppProviders: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <StyledEngineProvider injectFirst>
      <ThemeProvider theme={muiTheme}>
        <CssBaseline />
        <QueryClientProvider client={queryClient}>
          <AuthInitializer>{children}</AuthInitializer>
          <ToastNotification />
        </QueryClientProvider>
      </ThemeProvider>
    </StyledEngineProvider>
  );
};
