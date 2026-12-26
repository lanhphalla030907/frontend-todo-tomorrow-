import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

let accessToken = null;

export function setAccessToken(token) {
  accessToken = token || null;
}

export function getAccessToken() {
  return accessToken;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

let refreshPromise = null;

/**
 * Single-flight refresh. Dedupes concurrent refresh attempts (StrictMode double
 * mount, bootstrap + interceptor race, etc.) so the single-use rotated refresh
 * token is not consumed twice. The in-flight promise is shared and always
 * cleared when settled.
 */
export function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = apiClient
      .post('/auth/refresh', {}, { _skipAuthRefresh: true })
      .then((res) => {
        const newToken = res.data?.accessToken;
        if (!newToken) {
          throw new Error('Refresh response missing access token');
        }
        setAccessToken(newToken);
        return newToken;
      })
      .catch((error) => {
        // Preserve the real failure for callers; do not hide the status.
        setAccessToken(null);
        throw error;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config || {};
    const url = originalRequest.url || '';
    const isAuthRoute =
      url.includes('/auth/login') ||
      url.includes('/auth/register') ||
      url.includes('/auth/refresh');

    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !originalRequest._skipAuthRefresh &&
      !isAuthRoute
    ) {
      originalRequest._retry = true;

      try {
        const newToken = await refreshAccessToken();
        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        // Refresh genuinely failed (missing/expired/revoked/rotated cookie).
        // Surface the original request error to callers after auth is cleared.
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);
