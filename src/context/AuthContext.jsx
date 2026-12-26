import { createContext, useContext, useEffect, useState } from 'react';
import { apiClient, refreshAccessToken, setAccessToken } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // "initializing" on startup: do not render protected content until
  // session restoration completes.
  const [status, setStatus] = useState('initializing');

  useEffect(() => {
    let active = true;

    async function bootstrapSession() {
      try {
        // On a full page refresh the access token is memory-only and is gone.
        // Restore the session deterministically via the HttpOnly refresh cookie.
        // Uses the shared single-flight refresh so a StrictMode double-mount or
        // any concurrent 401-triggered refresh cannot rotate the same single-use
        // refresh token twice (which would revoke the session).
        const newAccessToken = await refreshAccessToken();

        const meResponse = await apiClient.get('/auth/me', {
          _skipAuthRefresh: true,
        });

        if (active) {
          setUser(meResponse.data?.user ?? null);
          setStatus('authenticated');
        }
      } catch {
        // Only treat as unauthenticated when this bootstrap attempt is still
        // the active one. (React StrictMode mounts/unmounts effects once in dev.)
        if (active) {
          // refreshAccessToken() already clears the in-memory token on failure,
          // but keep this defensive so auth state is always consistent.
          setAccessToken(null);
          setUser(null);
          setStatus('unauthenticated');
        }
      }
    }

    bootstrapSession();
    return () => {
      active = false;
    };
  }, []);

  async function login(credentials) {
    const { data } = await apiClient.post('/auth/login', credentials);
    setAccessToken(data?.accessToken);
    setUser(data?.user ?? null);
    setStatus('authenticated');
    return data;
  }

  async function register(payload) {
    const { data } = await apiClient.post('/auth/register', payload);
    return data;
  }

  async function logout() {
    try {
      await apiClient.post('/auth/logout', {}, { _skipAuthRefresh: true });
    } finally {
      setAccessToken(null);
      setUser(null);
      setStatus('unauthenticated');
    }
  }

  const isLoading = status === 'initializing';
  const isAuthenticated = status === 'authenticated' && Boolean(user);

  return (
    <AuthContext.Provider
      value={{
        user,
        status,
        isAuthenticated,
        isLoading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
}

/** Returns the auth context when present, or null (used by shared layout components). */
export function useOptionalAuth() {
  return useContext(AuthContext);
}
