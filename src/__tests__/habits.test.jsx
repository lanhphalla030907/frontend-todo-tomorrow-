import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import i18n from '../i18n/index.js';
import { HabitsPage } from '../pages/HabitsPage.jsx';
import { HabitDetailPage } from '../pages/HabitDetailPage.jsx';
import { HabitHistoryCalendar } from '../components/habits/HabitHistoryCalendar.jsx';

const mockGet = vi.hoisted(() => vi.fn());
const mockPost = vi.hoisted(() => vi.fn());
const mockPatch = vi.hoisted(() => vi.fn());
const mockDelete = vi.hoisted(() => vi.fn());

vi.mock('../api/client.js', () => ({
  apiClient: {
    get: mockGet,
    post: mockPost,
    patch: mockPatch,
    delete: mockDelete,
  },
}));

function renderWithProviders(ui, initialEntries = ['/habits']) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

const sampleHabit = {
  id: 'habit-1',
  title: 'Morning Walk',
  description: 'Walk 30 minutes',
  category: 'HEALTH',
  icon: 'heart',
  color: '#10B981',
  frequency: 'DAILY',
  scheduledDays: [],
  reminderEnabled: true,
  reminderTime: '07:00',
  startDate: '2026-12-20',
  archivedAt: null,
  completed: false,
  stats: {
    currentStreak: 3,
    longestStreak: 5,
    totalCompletions: 6,
    completionRate: 86,
    lastCompletedDate: '2026-12-26',
  },
};

const sampleOverallStats = {
  totalHabits: 1,
  activeHabits: 1,
  archivedHabits: 0,
  scheduledToday: 1,
  completedToday: 0,
  completionRateToday: 0,
  totalCompletions: 6,
  longestActiveStreak: 3,
};

describe('Habits Frontend', () => {
  beforeEach(async () => {
    mockGet.mockReset();
    mockPost.mockReset();
    mockPatch.mockReset();
    mockDelete.mockReset();
    await i18n.changeLanguage('en');
  });

  afterEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('renders HabitsPage stats, today list, check-in, and handles duplicate 409 error', async () => {
    mockGet.mockImplementation((url) => {
      if (url === '/habits/stats') {
        return Promise.resolve({ data: { data: sampleOverallStats } });
      }
      if (url === '/habits/today') {
        return Promise.resolve({
          data: {
            data: {
              date: '2026-12-27',
              summary: { scheduled: 1, completed: 0, remaining: 1 },
              habits: [sampleHabit],
            },
          },
        });
      }
      return Promise.resolve({
        data: {
          data: [sampleHabit],
          pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
        },
      });
    });

    mockPost.mockRejectedValueOnce({ response: { status: 409 } });

    renderWithProviders(<HabitsPage />);

    expect(await screen.findAllByText('Morning Walk')).not.toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Check in' }));

    expect(
      await screen.findByText('This habit is already checked in for this date.'),
    ).toBeInTheDocument();
  });

  it('validates create habit modal (title + SELECTED_DAYS weekdays)', async () => {
    mockGet.mockImplementation((url) => {
      if (url === '/habits/stats') {
        return Promise.resolve({ data: { data: sampleOverallStats } });
      }
      if (url === '/habits/today') {
        return Promise.resolve({
          data: { data: { date: '2026-12-27', summary: { scheduled: 0, completed: 0, remaining: 0 }, habits: [] } },
        });
      }
      return Promise.resolve({
        data: { data: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } },
      });
    });
    mockPost.mockResolvedValue({ data: { data: sampleHabit } });

    renderWithProviders(<HabitsPage />);
    await screen.findByText('No habits yet');

    fireEvent.click(screen.getByRole('button', { name: /New Habit/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Selected days' }));
    fireEvent.click(screen.getByRole('button', { name: 'Create habit' }));

    expect(await screen.findByText('Habit title is required.')).toBeInTheDocument();
    expect(screen.getByText('Select at least one weekday.')).toBeInTheDocument();
    expect(mockPost).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Habit title'), {
      target: { value: 'Gym' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Mon' }));
    fireEvent.click(screen.getByRole('button', { name: 'Create habit' }));

    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith(
        '/habits',
        expect.objectContaining({
          title: 'Gym',
          frequency: 'SELECTED_DAYS',
          scheduledDays: [1],
        }),
      );
    });
  });

  it('renders HabitDetailPage with history calendar and archive confirmation', async () => {
    mockGet.mockImplementation((url) => {
      if (url === '/habits/habit-1') {
        return Promise.resolve({ data: { data: sampleHabit } });
      }
      if (url === '/habits/habit-1/history') {
        return Promise.resolve({
          data: {
            data: [
              {
                id: 'c-1',
                habitId: 'habit-1',
                completedDate: '2026-12-26',
                note: 'Felt great',
                createdAt: '2026-12-26T03:00:00.000Z',
              },
            ],
            pagination: { page: 1, limit: 100, total: 1, totalPages: 1 },
          },
        });
      }
      return Promise.resolve({ data: { data: [] } });
    });
    mockDelete.mockResolvedValue({ data: { data: sampleHabit } });

    renderWithProviders(
      <Routes>
        <Route path="/habits/:id" element={<HabitDetailPage />} />
      </Routes>,
      ['/habits/habit-1'],
    );

    expect(await screen.findByText('Morning Walk')).toBeInTheDocument();
    expect(await screen.findByText('Felt great')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Archive' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Archive' }).at(-1));

    await waitFor(() => {
      expect(mockDelete).toHaveBeenCalledWith('/habits/habit-1');
    });
  });

  it('distinguishes unscheduled days from missed scheduled days in HabitHistoryCalendar', () => {
    const monOnlyHabit = {
      frequency: 'SELECTED_DAYS',
      scheduledDays: [1], // Monday only
      startDate: '2026-12-01',
    };

    const { container } = render(
      <HabitHistoryCalendar
        habit={monOnlyHabit}
        completedDates={['2026-12-07']}
      />,
    );

    expect(
      container.querySelector('[data-date="2026-12-07"]')?.getAttribute('data-status'),
    ).toBe('completed');
    expect(
      container.querySelector('[data-date="2026-12-14"]')?.getAttribute('data-status'),
    ).toBe('missed');
    expect(
      container.querySelector('[data-date="2026-12-15"]')?.getAttribute('data-status'),
    ).toBe('unscheduled');
  });

  it('renders Khmer translations properly', async () => {
    await i18n.changeLanguage('km');
    mockGet.mockImplementation((url) => {
      if (url === '/habits/stats') {
        return Promise.resolve({ data: { data: sampleOverallStats } });
      }
      if (url === '/habits/today') {
        return Promise.resolve({
          data: {
            data: {
              date: '2026-12-27',
              summary: { scheduled: 0, completed: 0, remaining: 0 },
              habits: [],
            },
          },
        });
      }
      return Promise.resolve({
        data: { data: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } },
      });
    });

    renderWithProviders(<HabitsPage />);

    expect(await screen.findByText('ទម្លាប់')).toBeInTheDocument();
    expect(screen.getByText('បង្កើតទម្លាប់ថ្មី')).toBeInTheDocument();
  });
});
