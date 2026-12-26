import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { AuthProvider, useAuth } from '../context/AuthContext.jsx';
import { ProtectedRoute } from '../components/ProtectedRoute.jsx';
import { GuestRoute } from '../components/GuestRoute.jsx';
import { LoginPage } from '../pages/LoginPage.jsx';

const mockGet = vi.hoisted(() => vi.fn());
const mockPost = vi.hoisted(() => vi.fn());
const mockSetAccessToken = vi.hoisted(() => vi.fn());
// AuthContext now bootstraps via the shared refreshAccessToken() (single-flight).
// Mock it to behave like the real one: POST /auth/refresh then set token.
const mockRefreshAccessToken = vi.hoisted(() =>
  vi.fn(async () => {
    const res = await mockPost('/auth/refresh', {}, { _skipAuthRefresh: true });
    const token = res?.data?.accessToken;
    if (!token) {
      mockSetAccessToken(null);
      throw new Error('Refresh response missing access token');
    }
    mockSetAccessToken(token);
    return token;
  }),
);

vi.mock('../api/client.js', () => ({
  apiClient: { get: mockGet, post: mockPost },
  setAccessToken: mockSetAccessToken,
  getAccessToken: vi.fn(() => null),
  refreshAccessToken: mockRefreshAccessToken,
}));

const user = { id: 1, name: 'Alex Rivera', email: 'alex@example.com' };

function ProtectedProbe() {
  return <div>Protected Content</div>;
}

function renderWithAuth(initialEntry = '/dashboard') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<GuestRoute><LoginPage /></GuestRoute>} />
          <Route
            path="/dashboard"
            element={<ProtectedRoute><ProtectedProbe /></ProtectedRoute>}
          />
          <Route
            path="/tasks"
            element={<ProtectedRoute><div>Tasks Page</div></ProtectedRoute>}
          />
          <Route
            path="/notes"
            element={<ProtectedRoute><div>Notes Page</div></ProtectedRoute>}
          />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  mockGet.mockReset();
  mockPost.mockReset();
  mockSetAccessToken.mockReset();
  mockRefreshAccessToken.mockClear();
});

afterEach(() => {
  cleanup();
});

afterEach(() => {
  cleanup();
});

describe('Auth bootstrap / session persistence', () => {
  it('shows loading during initialization and does not render protected content early', async () => {
    // Refresh call hangs -> still initializing
    mockPost.mockReturnValue(new Promise(() => {}));
    mockGet.mockReturnValue(new Promise(() => {}));

    renderWithAuth('/dashboard');

    expect(screen.getByText('Verifying your session...')).toBeInTheDocument();
    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
  });

  it('restores session on refresh via /auth/refresh then /auth/me', async () => {
    mockPost.mockResolvedValueOnce({ data: { accessToken: 'restored-token' } });
    mockGet.mockResolvedValueOnce({ data: { user } });

    renderWithAuth('/dashboard');

    await waitFor(() =>
      expect(screen.getByText('Protected Content')).toBeInTheDocument(),
    );

    // Refresh-first bootstrap (deterministic, uses HttpOnly cookie).
    expect(mockPost).toHaveBeenCalledWith('/auth/refresh', {}, { _skipAuthRefresh: true });
    expect(mockSetAccessToken).toHaveBeenCalledWith('restored-token');
    expect(mockGet).toHaveBeenCalledWith('/auth/me', { _skipAuthRefresh: true });
  });

  it('redirects to /login only when session restoration genuinely fails', async () => {
    mockPost.mockRejectedValueOnce(new Error('no refresh cookie'));

    renderWithAuth('/dashboard');

    await waitFor(() =>
      expect(screen.getByText('Welcome back')).toBeInTheDocument(),
    );
    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
    expect(mockSetAccessToken).toHaveBeenCalledWith(null);
  });

  it('keeps user authenticated when refreshing a protected route (F5 scenario)', async () => {
    mockPost.mockResolvedValueOnce({ data: { accessToken: 'restored-token' } });
    mockGet.mockResolvedValueOnce({ data: { user } });

    renderWithAuth('/tasks');

    await waitFor(() =>
      expect(screen.getByText('Tasks Page')).toBeInTheDocument(),
    );
    expect(screen.queryByText('Welcome back')).not.toBeInTheDocument();
  });
});

describe('GuestRoute', () => {
  it('redirects authenticated users from /login to /dashboard', async () => {
    mockPost.mockResolvedValueOnce({ data: { accessToken: 'restored-token' } });
    mockGet.mockResolvedValueOnce({ data: { user } });

    renderWithAuth('/login');

    await waitFor(() =>
      expect(screen.getByText('Protected Content')).toBeInTheDocument(),
    );
  });

  it('renders login page for unauthenticated users after init completes', async () => {
    mockPost.mockRejectedValueOnce(new Error('no session'));

    renderWithAuth('/login');

    await waitFor(() =>
      expect(screen.getByText('Welcome back')).toBeInTheDocument(),
    );
  });
});

describe('Login / logout', () => {
  it('sets session on login and redirects to dashboard by default', async () => {
    // bootstrap: not authenticated
    mockPost.mockRejectedValueOnce(new Error('no session'));
    // login call
    mockPost.mockResolvedValueOnce({ data: { accessToken: 'tok', user } });

    renderWithAuth('/login');

    await waitFor(() =>
      expect(screen.getByLabelText('Email')).toBeInTheDocument(),
    );

    fireEventChange(screen.getByLabelText('Email'), 'alex@example.com');
    fireEventChange(screen.getByLabelText('Password'), 'secret');
    screen.getByRole('button', { name: /sign in/i }).click();

    await waitFor(() =>
      expect(screen.getByText('Protected Content')).toBeInTheDocument(),
    );
    expect(mockSetAccessToken).toHaveBeenCalledWith('tok');
  });

  it('logout clears auth state and redirects to /login', async () => {
    // bootstrap restores session
    mockPost.mockResolvedValueOnce({ data: { accessToken: 'restored-token' } });
    mockGet.mockResolvedValueOnce({ data: { user } });
    // logout call
    mockPost.mockResolvedValueOnce({});

    function LogoutTrigger() {
      const { logout } = useAuth();
      const navigate = useNavigate();
      return <button onClick={async () => { await logout(); navigate('/login', { replace: true }); }}>Do logout</button>;
    }

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<div>Login Screen</div>} />
            <Route path="/dashboard" element={<ProtectedRoute><LogoutTrigger /></ProtectedRoute>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    const btn = await screen.findByRole('button', { name: /do logout/i });
    btn.click();

    await waitFor(() =>
      expect(screen.getByText('Login Screen')).toBeInTheDocument(),
    );
    expect(mockPost).toHaveBeenCalledWith('/auth/logout', {}, { _skipAuthRefresh: true });
    expect(mockSetAccessToken).toHaveBeenLastCalledWith(null);
  });
});

function fireEventChange(input, value) {
  // use native setter to work with React controlled input in tests
  const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  nativeInputValueSetter.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}
