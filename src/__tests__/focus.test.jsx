import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import i18n from '../i18n/index.js';
import { FocusPage } from '../pages/FocusPage.jsx';
import {
  calculateRemainingSeconds,
  formatCountdown,
} from '../utils/focus.js';
import {
  completeFocusSession,
  getActiveFocusSession,
  getFocusGoal,
  interruptFocusSession,
  startFocusSession,
} from '../api/focus.js';

const mockGet = vi.hoisted(() => vi.fn());
const mockPost = vi.hoisted(() => vi.fn());
const mockPut = vi.hoisted(() => vi.fn());

vi.mock('../api/client.js', () => ({
  apiClient: {
    get: mockGet,
    post: mockPost,
    put: mockPut,
  },
}));

function renderFocusPage() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/focus']}>
        <FocusPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const FIXED_NOW = new Date('2026-12-27T05:00:00.000Z');

const sampleStats = {
  todayFocusMinutes: 50,
  completedFocusSessions: 2,
  dailyGoal: {
    targetMinutes: 120,
    enabled: true,
    completedMinutes: 50,
    progressPercentage: 42,
  },
};

const sampleGoal = {
  id: 'goal-1',
  targetMinutes: 120,
  enabled: true,
};

function setupDefaultMocks({ active = null, sessions = [], tasks = [] } = {}) {
  mockGet.mockImplementation((url) => {
    if (url === '/focus/sessions/active') {
      return Promise.resolve({ data: { data: active } });
    }
    if (url === '/focus/stats') {
      return Promise.resolve({ data: { data: sampleStats } });
    }
    if (url === '/focus/goal') {
      return Promise.resolve({ data: { data: sampleGoal } });
    }
    if (url === '/focus/sessions') {
      return Promise.resolve({
        data: {
          data: sessions,
          pagination: {
            page: 1,
            limit: 10,
            total: sessions.length,
            totalPages: sessions.length > 0 ? 1 : 0,
          },
        },
      });
    }
    if (url === '/tasks') {
      return Promise.resolve({ data: { data: tasks } });
    }
    return Promise.resolve({ data: { data: null } });
  });
}

describe('Focus Mode Frontend', () => {
  beforeEach(async () => {
    mockGet.mockReset();
    mockPost.mockReset();
    mockPut.mockReset();
    window.localStorage.clear();
    await i18n.changeLanguage('en');
  });

  afterEach(async () => {
    vi.useRealTimers();
    await i18n.changeLanguage('en');
  });

  it('computes remaining countdown accurately from server timestamps', () => {
    const session = {
      startedAt: '2026-12-27T05:00:00.000Z',
      plannedDurationSeconds: 1500,
    };

    expect(
      calculateRemainingSeconds(session, Date.parse('2026-12-27T05:00:00.000Z')),
    ).toBe(1500);
    expect(
      calculateRemainingSeconds(session, Date.parse('2026-12-27T05:10:00.000Z')),
    ).toBe(900);
    expect(
      calculateRemainingSeconds(session, Date.parse('2026-12-27T05:30:00.000Z')),
    ).toBe(0);
    expect(formatCountdown(1500)).toBe('25:00');
    expect(formatCountdown(3661)).toBe('1:01:01');
  });

  it('calls Focus API endpoints with expected paths and payloads', async () => {
    mockPost.mockResolvedValue({ data: { data: { id: 's1' } } });
    mockGet.mockResolvedValue({ data: { data: { id: 's1' } } });

    await startFocusSession({
      type: 'FOCUS',
      mode: 'POMODORO',
      plannedDurationSeconds: 1500,
    });
    expect(mockPost).toHaveBeenCalledWith('/focus/sessions', {
      type: 'FOCUS',
      mode: 'POMODORO',
      plannedDurationSeconds: 1500,
    });

    await getActiveFocusSession();
    expect(mockGet).toHaveBeenCalledWith('/focus/sessions/active');

    await getFocusGoal();
    expect(mockGet).toHaveBeenCalledWith('/focus/goal');

    await completeFocusSession('s1');
    expect(mockPost).toHaveBeenCalledWith('/focus/sessions/s1/complete');

    await interruptFocusSession('s1');
    expect(mockPost).toHaveBeenCalledWith('/focus/sessions/s1/interrupt');
  });

  it('renders daily goal, stats, empty history, and starts a task-linked session', async () => {
    setupDefaultMocks({
      tasks: [{ id: 'task-1', title: 'Write V2.3 specs' }],
    });
    mockPost.mockResolvedValue({
      data: {
        data: {
          id: 'session-1',
          type: 'FOCUS',
          mode: 'POMODORO',
          status: 'IN_PROGRESS',
          plannedDurationSeconds: 1500,
          startedAt: new Date().toISOString(),
          taskId: 'task-1',
          task: { id: 'task-1', title: 'Write V2.3 specs' },
        },
      },
    });

    renderFocusPage();

    expect(await screen.findByText('50 / 120 min')).toBeInTheDocument();
    expect(screen.getByText('42%')).toBeInTheDocument();
    expect(screen.getByText('No focus sessions yet')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Link a task (optional)'), {
      target: { value: 'task-1' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Start Focus' }));

    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith('/focus/sessions', {
        type: 'FOCUS',
        mode: 'POMODORO',
        plannedDurationSeconds: 1500,
        taskId: 'task-1',
      });
    });
  });

  it('recovers an active session after mount and allows manual interruption', async () => {
    const active = {
      id: 'active-1',
      type: 'FOCUS',
      mode: 'POMODORO',
      status: 'IN_PROGRESS',
      plannedDurationSeconds: 1500,
      startedAt: new Date(Date.now() - 600_000).toISOString(), // 10m elapsed -> 15m left
      task: { id: 'task-1', title: 'Deep work' },
    };
    setupDefaultMocks({ active });
    mockPost.mockResolvedValue({
      data: { data: { ...active, status: 'INTERRUPTED' } },
    });

    renderFocusPage();

    expect(await screen.findByText('Task: Deep work')).toBeInTheDocument();
    const interruptBtn = screen.getByRole('button', {
      name: 'Interrupt Session',
    });
    fireEvent.click(interruptBtn);
    fireEvent.click(interruptBtn);

    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledTimes(1);
    });
    expect(mockPost).toHaveBeenCalledWith('/focus/sessions/active-1/interrupt');
    expect(
      await screen.findByText('Session interrupted and recorded.'),
    ).toBeInTheDocument();
  });

  it('automatically completes once when countdown reaches zero', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(FIXED_NOW);

    const active = {
      id: 'exp-1',
      type: 'FOCUS',
      mode: 'POMODORO',
      status: 'IN_PROGRESS',
      plannedDurationSeconds: 60,
      startedAt: new Date(FIXED_NOW.getTime() - 59_000).toISOString(), // 1s remaining
    };
    setupDefaultMocks({ active });
    mockPost.mockResolvedValue({
      data: { data: { ...active, status: 'COMPLETED' } },
    });

    renderFocusPage();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1500);
    });

    expect(mockPost).toHaveBeenCalledTimes(1);
    expect(mockPost).toHaveBeenCalledWith('/focus/sessions/exp-1/complete');
    expect(
      await screen.findByText('Session completed! Great focus work.'),
    ).toBeInTheDocument();
  });

  it('shows error banner when loading focus data fails', async () => {
    mockGet.mockRejectedValue(new Error('Network down'));
    renderFocusPage();

    expect(
      await screen.findByText('Unable to load focus data. Please try again.'),
    ).toBeInTheDocument();
  });
});
