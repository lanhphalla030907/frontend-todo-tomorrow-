import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act } from 'react';
import i18n from '../i18n/index.js';
import { AdminDashboardPage } from '../pages/AdminDashboardPage.jsx';
import { AdminUsersPage } from '../pages/AdminUsersPage.jsx';

const mockGet = vi.hoisted(() => vi.fn());
vi.mock('../api/client.js', () => ({
  apiClient: { get: mockGet, post: vi.fn() },
}));

function renderPage(component) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 0 } },
  });
  return render(
    <QueryClientProvider client={queryClient}>{component}</QueryClientProvider>,
  );
}

const overviewPayload = {
  data: {
    timezone: 'Asia/Phnom_Penh',
    generatedAt: '2026-12-25T05:00:00.000Z',
    kpis: {
      totalUsers: 12,
      activeUsersToday: 3,
      newUsersToday: 2,
      activeUsersLast7Days: 5,
      activeUsersLast30Days: 8,
      totalTasks: 40,
    },
  },
};

const growthPayload = {
  data: {
    range: '30d',
    totalNewUsers: 5,
    series: [
      { date: '2026-12-24', newUsers: 2 },
      { date: '2026-12-25', newUsers: 3 },
    ],
  },
};

const activityPayload = {
  data: {
    summary: { dailyActiveUsers: 3, weeklyActiveUsers: 5, monthlyActiveUsers: 8 },
    daily: [{ date: '2026-12-25', activeUsers: 3 }],
    weekly: [{ weekStart: '2026-12-21', activeUsers: 5 }],
    monthly: [{ month: '2026-12', activeUsers: 8 }],
  },
};

const engagementPayload = {
  data: {
    totals: { tasksCreated: 4, tasksCompleted: 2, notesCreated: 1 },
    series: [
      {
        date: '2026-12-25',
        tasksCreated: 4,
        tasksCompleted: 2,
        notesCreated: 1,
      },
    ],
  },
};

function mockDashboardApi() {
  mockGet.mockImplementation((url) => {
    if (url === '/admin/dashboard/overview') {
      return Promise.resolve({ data: overviewPayload });
    }
    if (url === '/admin/dashboard/user-growth') {
      return Promise.resolve({ data: growthPayload });
    }
    if (url === '/admin/dashboard/user-activity') {
      return Promise.resolve({ data: activityPayload });
    }
    if (url === '/admin/dashboard/engagement') {
      return Promise.resolve({ data: engagementPayload });
    }
    return Promise.reject(new Error(`Unexpected URL: ${url}`));
  });
}

const usersPayload = {
  data: {
    users: [
      {
        id: 'u1',
        name: 'Alice Admin',
        email: 'alice@example.com',
        role: 'ADMIN',
        createdAt: '2026-12-24T18:00:00.000Z',
        lastActiveAt: '2026-12-25T04:00:00.000Z',
        totalTasks: 7,
        status: 'ACTIVE',
      },
      {
        id: 'u2',
        name: 'Bob User',
        email: 'bob@example.com',
        role: 'USER',
        createdAt: '2026-12-20T02:00:00.000Z',
        lastActiveAt: null,
        totalTasks: 0,
        status: 'INACTIVE',
      },
    ],
    pagination: { page: 1, limit: 10, total: 2, totalPages: 1 },
  },
};

beforeEach(async () => {
  mockGet.mockReset();
  await act(async () => {
    await i18n.changeLanguage('en');
  });
});

afterEach(async () => {
  await act(async () => {
    await i18n.changeLanguage('en');
  });
});

describe('AdminDashboardPage', () => {
  it('renders all 6 KPIs and the three analytics charts from real API data', async () => {
    mockDashboardApi();
    renderPage(<AdminDashboardPage />);

    expect(
      await screen.findByRole('heading', { name: 'User Growth' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'User Activity' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Engagement' }),
    ).toBeInTheDocument();

    expect(screen.getByText('Total Users')).toBeInTheDocument();
    expect(screen.getByText('Daily Active Users')).toBeInTheDocument();
    expect(screen.getByText('New Users Today')).toBeInTheDocument();
    expect(screen.getByText('Weekly Active Users')).toBeInTheDocument();
    expect(screen.getByText('Monthly Active Users')).toBeInTheDocument();
    expect(screen.getByText('Total Tasks')).toBeInTheDocument();

    expect(await screen.findByText('12')).toBeInTheDocument();
    expect(screen.getAllByText('3').length).toBeGreaterThan(0);
    expect(screen.getByText('40')).toBeInTheDocument();
    expect(screen.getByText('Total new users')).toBeInTheDocument();
    expect(screen.getAllByText('5').length).toBeGreaterThan(0);

    expect(screen.getByText(/How DAU, WAU, and MAU are defined/i)).toBeInTheDocument();
  });

  it('refetches charts when the range is changed', async () => {
    mockDashboardApi();
    renderPage(<AdminDashboardPage />);

    await screen.findByRole('heading', { name: 'User Growth' });

    const group = screen.getByRole('group', {
      name: 'Select analytics date range: User Growth',
    });
    fireEvent.click(
      Array.from(group.querySelectorAll('button')).find(
        (btn) => btn.textContent === '7 days',
      ),
    );

    await waitFor(() =>
      expect(mockGet).toHaveBeenCalledWith('/admin/dashboard/user-growth', {
        params: { range: '7d' },
      }),
    );
    expect(mockGet).toHaveBeenCalledWith('/admin/dashboard/engagement', {
      params: { range: '7d' },
    });
  });

  it('shows an error banner when overview fails', async () => {
    mockGet.mockRejectedValue(new Error('Forbidden'));
    renderPage(<AdminDashboardPage />);

    expect(
      await screen.findByText(/Unable to load admin analytics/i),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Unable to load chart data/i).length).toBe(3);
  });

  it('renders Khmer translations when language is km', async () => {
    await act(async () => {
      await i18n.changeLanguage('km');
    });
    mockDashboardApi();
    renderPage(<AdminDashboardPage />);

    expect(
      await screen.findByRole('heading', { name: 'កំណើនអ្នកប្រើប្រាស់' }),
    ).toBeInTheDocument();
    expect(screen.getByText('អ្នកប្រើប្រាស់សរុប')).toBeInTheDocument();
  });
});

describe('AdminUsersPage', () => {
  it('renders the user table with status, role, task totals and pagination', async () => {
    mockGet.mockResolvedValue({ data: usersPayload });
    renderPage(<AdminUsersPage />);

    expect(
      await screen.findByRole('heading', { name: 'User Management' }),
    ).toBeInTheDocument();
    expect((await screen.findAllByText('Alice Admin')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('alice@example.com').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Bob User').length).toBeGreaterThan(0);
    expect(screen.getAllByText('7').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Active').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Inactive').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Admin').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Never').length).toBeGreaterThan(0);
    expect(screen.getByText(/Showing 1–2 of 2 users/)).toBeInTheDocument();

    expect(mockGet).toHaveBeenCalledWith('/admin/users', {
      params: {
        page: 1,
        limit: 10,
        search: undefined,
        activity: 'all',
        sortBy: 'createdAt',
        sortOrder: 'desc',
      },
    });
  });

  it('passes search, activity filter and sort parameters to the API', async () => {
    mockGet.mockResolvedValue({ data: usersPayload });
    renderPage(<AdminUsersPage />);

    await screen.findAllByText('Alice Admin');

    fireEvent.change(screen.getByLabelText('Search users'), {
      target: { value: 'alice' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Active last 7 days' }));
    fireEvent.change(screen.getByRole('combobox', { name: 'Sort by' }), {
      target: { value: 'lastActiveAt' },
    });

    await waitFor(() =>
      expect(mockGet).toHaveBeenCalledWith('/admin/users', {
        params: {
          page: 1,
          limit: 10,
          search: 'alice',
          activity: '7d',
          sortBy: 'lastActiveAt',
          sortOrder: 'desc',
        },
      }),
    );
  });

  it('navigates to the next page when pagination button is clicked', async () => {
    mockGet.mockImplementation((_url, { params }) =>
      Promise.resolve({
        data: {
          ...usersPayload,
          data: {
            ...usersPayload.data,
            pagination: {
              page: params.page,
              limit: 10,
              total: 25,
              totalPages: 3,
            },
          },
        },
      }),
    );
    renderPage(<AdminUsersPage />);

    await screen.findAllByText('Alice Admin');
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));

    await waitFor(() =>
      expect(mockGet).toHaveBeenCalledWith(
        '/admin/users',
        expect.objectContaining({ params: expect.objectContaining({ page: 2 }) }),
      ),
    );
  });

  it('shows empty state when no users match', async () => {
    mockGet.mockResolvedValue({
      data: {
        data: {
          users: [],
          pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
        },
      },
    });
    renderPage(<AdminUsersPage />);

    expect(
      await screen.findByText('No users match your filters'),
    ).toBeInTheDocument();
  });

  it('shows error state when the request fails', async () => {
    mockGet.mockRejectedValue(new Error('Forbidden'));
    renderPage(<AdminUsersPage />);

    expect(
      await screen.findByText(/Unable to load users/i),
    ).toBeInTheDocument();
  });
});
