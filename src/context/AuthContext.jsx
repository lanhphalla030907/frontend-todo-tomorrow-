import { createContext, useContext, useEffect, useState } from 'react';
import { apiClient, refreshAccessToken, setAccessToken } from '../api/client.js';

const AuthContext = createContext(null);

const BOOTSTRAP_RETRY_DELAY_MS = 1500;

function isTransientAuthError(error) {
  if (!error) return false;
  if (error.code === 'ERR_NETWORK' || error.code === 'ECONNABORTED') {
    return true;
  }
  const status = error.response?.status;
  return status === 502 || status === 503 || status === 504;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // "initializing" on startup: do not render protected content until
  // session restoration completes.
  const [status, setStatus] = useState('initializing');

  useEffect(() => {
    let active = true;
    let retryTimer = null;

    async function restoreSession(canRetry) {
      try {
        // On a full page refresh the access token is memory-only and is gone.
        // Restore the session deterministically via the HttpOnly refresh cookie.
        // Uses the shared single-flight refresh so a StrictMode double-mount or
        // any concurrent 401-triggered refresh cannot rotate the same single-use
        // refresh token twice (which would revoke the session).
        await refreshAccessToken();

        const meResponse = await apiClient.get('/auth/me', {
          _skipAuthRefresh: true,
        });

        if (active) {
          setUser(meResponse.data?.user ?? null);
          setStatus('authenticated');
        }
      } catch (error) {
        if (!active) return;

        // Retry once on transient network failures or Render cold-start gateway
        // errors so temporary blips do not immediately bounce users to /login.
        if (canRetry && isTransientAuthError(error)) {
          retryTimer = window.setTimeout(() => {
            if (active) {
              restoreSession(false);
            }
          }, BOOTSTRAP_RETRY_DELAY_MS);
          return;
        }

        // Only treat as unauthenticated when this bootstrap attempt is still
        // the active one. (React StrictMode mounts/unmounts effects once in dev.)
        // refreshAccessToken() already clears the in-memory token on failure,
        // but keep this defensive so auth state is always consistent.
        setAccessToken(null);
        setUser(null);
        setStatus('unauthenticated');
      }
    }

    restoreSession(true);
    return () => {
      active = false;
      if (retryTimer !== null) {
        window.clearTimeout(retryTimer);
      }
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
