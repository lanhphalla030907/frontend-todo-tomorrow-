import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from '../App.jsx';
import { Sidebar } from '../layouts/Sidebar.jsx';
import { AuthProvider } from '../context/AuthContext.jsx';

const mockGet = vi.hoisted(() => vi.fn());
const mockPost = vi.hoisted(() => vi.fn());
const mockSetAccessToken = vi.hoisted(() => vi.fn());
const mockRefreshAccessToken = vi.hoisted(() =>
  vi.fn(async () => {
    const res = await mockPost('/auth/refresh', {}, { _skipAuthRefresh: true });
    const token = res?.data?.accessToken;
    if (!token) {
      mockSetAccessToken(null);
      throw new Error('No refresh token');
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

const adminUser = {
  id: 'u-admin',
  name: 'Admin',
  email: 'admin@example.com',
  role: 'ADMIN',
};
const normalUser = {
  id: 'u-user',
  name: 'Alex',
  email: 'alex@example.com',
  role: 'USER',
};

function LocationProbe({ onLocation }) {
  const location = useLocation();
  onLocation(location.pathname);
  return null;
}

function renderApp(entry, user) {
  let currentPath = '';
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  mockPost.mockImplementation((url) => {
    if (url === '/auth/refresh') {
      return user
        ? Promise.resolve({ data: { accessToken: 'tok' } })
        : Promise.reject(new Error('no session'));
    }
    return Promise.resolve({ data: {} });
  });
  mockGet.mockImplementation((url) => {
    if (url === '/auth/me') return Promise.resolve({ data: { user } });
    if (url === '/admin/dashboard/overview') {
      return Promise.resolve({
        data: { data: { timezone: 'Asia/Phnom_Penh', kpis: {} } },
      });
    }
    if (url.startsWith('/admin/')) {
      return Promise.resolve({ data: { data: {} } });
    }
    return Promise.resolve({ data: { data: {} } });
  });

  const result = render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[entry]}>
        <LocationProbe onLocation={(path) => { currentPath = path; }} />
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );

  return {
    ...result,
    getPath: () => currentPath,
  };
}

beforeEach(() => {
  mockGet.mockReset();
  mockPost.mockReset();
  mockSetAccessToken.mockReset();
  mockRefreshAccessToken.mockClear();
});

describe('Admin route protection', () => {
  it('allows ADMIN users to view /admin and shows admin sidebar links', async () => {
    renderApp('/admin', adminUser);

    expect(
      await screen.findByRole('heading', { name: 'Admin Analytics' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Admin Dashboard' }),
    ).toHaveAttribute('href', '/admin');
    expect(
      screen.getByRole('link', { name: 'User Management' }),
    ).toHaveAttribute('href', '/admin/users');
  });

  it('allows ADMIN users to view /admin/users', async () => {
    renderApp('/admin/users', adminUser);

    expect(
      await screen.findByRole('heading', { name: 'User Management' }),
    ).toBeInTheDocument();
  });

  it('blocks normal USERs from /admin without calling admin APIs', async () => {
    const { getPath } = renderApp('/admin', normalUser);

    expect(
      await screen.findByText('Administrator access required'),
    ).toBeInTheDocument();
    expect(getPath()).toBe('/admin');
    expect(mockGet).not.toHaveBeenCalledWith(
      expect.stringContaining('/admin/dashboard'),
    );
    expect(
      screen.queryByRole('link', { name: 'Admin Dashboard' }),
    ).not.toBeInTheDocument();
  });

  it('redirects unauthenticated visitors from /admin to /login', async () => {
    const { getPath } = renderApp('/admin', null);

    await waitFor(() => expect(getPath()).toBe('/login'));
    expect(await screen.findByText('Welcome back')).toBeInTheDocument();
  });
});

describe('Sidebar admin navigation visibility', () => {
  it('hides admin links for users without the ADMIN role', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <Sidebar isOpen={false} onClose={() => {}} />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(screen.queryByText('Administration')).not.toBeInTheDocument();
  });
});
