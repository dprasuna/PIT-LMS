import React, { useCallback, useEffect, useState } from 'react';
import { AdminPortal } from './components/AdminPortal';
import { LoginScreen } from './components/LoginScreen';
import { OfflineIndicator } from './components/PWAControls';
import { StudentPortal } from './components/StudentPortal';
import { ToastProvider, useToast } from './components/Toast';
import type { User } from './types';
import { apiFetch, registerUnauthorizedHandler, setAuthToken } from './utils/api';

const AppRouter: React.FC = () => {
  const { showToast } = useToast();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    registerUnauthorizedHandler((message) => {
      setAuthToken(null);
      setUser(null);
      showToast(message || 'Your session has ended. Please sign in again.', 'error');
    });
  }, [showToast]);

  const handleLogout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors during logout
    } finally {
      setAuthToken(null);
      setUser(null);
      showToast('Signed out successfully.', 'info');
    }
  }, [showToast]);

  return (
    <>
      {!user ? (
        <LoginScreen onAuthenticated={setUser} />
      ) : user.role === 'admin' ? (
        <AdminPortal user={user} onLogout={handleLogout} />
      ) : (
        <StudentPortal user={user} onLogout={handleLogout} />
      )}
      <OfflineIndicator />
    </>
  );
};

export default function App() {
  return (
    <ToastProvider>
      <AppRouter />
    </ToastProvider>
  );
}
