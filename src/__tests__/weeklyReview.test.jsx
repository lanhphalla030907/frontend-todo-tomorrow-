import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import i18n from '../i18n/index.js';
import { WeeklyReviewPage } from '../pages/WeeklyReviewPage.jsx';
import { getCurrentWeekMonday, shiftDateString } from '../utils/weeklyReview.js';

const mockGet = vi.hoisted(() => vi.fn());

vi.mock('../api/client.js', () => ({
  apiClient: {
    get: mockGet,
  },
}));

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/weekly-review']}>
        <WeeklyReviewPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const currentMonday = getCurrentWeekMonday();

const sampleSummary = {
  weekStart: currentMonday,
  weekEnd: shiftDateString(currentMonday, 6),
  timezone: 'Asia/Phnom_Penh',
  tasks: {
    totalDue: 10,
    completed: 7,
    incomplete: 3,
    overdue: 1,
    completionRate: 70,
  },
  habits: {
    scheduledOccurrences: 14,
    completedOccurrences: 11,
    missedOccurrences: 3,
    weeklyConsistency: 79,
  },
  focus: {
    totalFocusMinutes: 150,
    completedSessions: 6,
    averageSessionSeconds: 1500,
    dailyGoalTargetMinutes: 60,
    dailyGoalEnabled: true,
    daysGoalAchieved: 3,
    byDay: [],
  },
  flashcards: {
    totalReviews: 24,
    uniqueCardsReviewed: 12,
    ratingDistribution: { AGAIN: 2, HARD: 4, GOOD: 12, EASY: 6 },
    byDay: [],
  },
  dailyActivity: Array.from({ length: 7 }, (_, i) => ({
    date: shiftDateString(currentMonday, i),
    isFuture: i >= 5,
    tasksCompleted: i === 0 ? 3 : 1,
    habitsCompleted: i === 0 ? 2 : 1,
    focusMinutes: i === 0 ? 60 : 20,
    flashcardReviews: i === 0 ? 8 : 3,
  })),
};

const emptySummary = {
  weekStart: currentMonday,
  weekEnd: shiftDateString(currentMonday, 6),
  timezone: 'Asia/Phnom_Penh',
  tasks: { totalDue: 0, completed: 0, incomplete: 0, overdue: 0, completionRate: 0 },
  habits: { scheduledOccurrences: 0, completedOccurrences: 0, missedOccurrences: 0, weeklyConsistency: 0 },
  focus: {
    totalFocusMinutes: 0,
    completedSessions: 0,
    averageSessionSeconds: 0,
    dailyGoalTargetMinutes: 120,
    dailyGoalEnabled: true,
    daysGoalAchieved: 0,
    byDay: [],
  },
  flashcards: {
    totalReviews: 0,
    uniqueCardsReviewed: 0,
    ratingDistribution: { AGAIN: 0, HARD: 0, GOOD: 0, EASY: 0 },
    byDay: [],
  },
  dailyActivity: [],
};

describe('WeeklyReviewPage', () => {
  beforeEach(async () => {
    mockGet.mockReset();
    await i18n.changeLanguage('en');
  });

  afterEach(async () => {
    await i18n.changeLanguage('en');
  });

  function mockSummaryWithoutReflection() {
    mockGet.mockImplementation((url) =>
      Promise.resolve({
        data: {
          data: url === '/weekly-review/reflection' ? null : sampleSummary,
        },
      }),
    );
  }

  it('renders all four metric groups, task date note, and prevents next-week navigation on current week', async () => {
    mockSummaryWithoutReflection();

    renderPage();

    expect(screen.getByText('Weekly Review')).toBeInTheDocument();
    expect(await screen.findByText('70%')).toBeInTheDocument(); // Tasks completion rate
    expect(screen.getAllByText('79%').length).toBeGreaterThanOrEqual(1); // Habits consistency
    expect(screen.getAllByText('150 min').length).toBeGreaterThanOrEqual(1); // Focus
    expect(screen.getByText('3 / 7')).toBeInTheDocument(); // Goal days hit
    expect(screen.getByText('Good: 12')).toBeInTheDocument(); // Flashcards rating
    expect(
      screen.getByText('Completed Tasks by Scheduled Date'),
    ).toBeInTheDocument();

    // Next week button disabled on current week
    expect(screen.getByRole('button', { name: 'Next week' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Current week' })).toBeDisabled();
    expect(screen.getAllByText('Upcoming').length).toBe(2);
  });

  it('navigates to previous week and back to current week', async () => {
    const prevMonday = shiftDateString(currentMonday, -7);
    mockSummaryWithoutReflection();

    renderPage();
    await screen.findByText('70%');

    fireEvent.click(screen.getByRole('button', { name: 'Previous week' }));

    await waitFor(() => {
      expect(mockGet).toHaveBeenCalledWith('/weekly-review/summary', {
        params: { weekStart: prevMonday },
      });
    });

    expect(screen.getByRole('button', { name: 'Next week' })).not.toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Current week' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Next week' })).toBeDisabled();
    });
  });

  it('shows empty state when no activity exists in the selected week', async () => {
    mockGet.mockImplementation((url) =>
      Promise.resolve({
        data: {
          data: url === '/weekly-review/reflection' ? null : emptySummary,
        },
      }),
    );

    renderPage();

    expect(
      await screen.findByText('No activity recorded this week'),
    ).toBeInTheDocument();
  });

  it('shows error banner with working retry button', async () => {
    let summaryAttempts = 0;
    mockGet.mockImplementation((url) => {
      if (url === '/weekly-review/reflection') {
        return Promise.resolve({ data: { data: null } });
      }
      summaryAttempts += 1;
      if (summaryAttempts === 1) {
        return Promise.reject(new Error('Network error'));
      }
      return Promise.resolve({ data: { data: sampleSummary } });
    });

    renderPage();

    expect(
      await screen.findByText(
        'Unable to load weekly review summary. Please try again.',
      ),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('70%')).toBeInTheDocument();
  });
});
