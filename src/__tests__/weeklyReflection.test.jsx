import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import i18n from '../i18n/index.js';
import { WeeklyReflectionSection } from '../components/weeklyReview/WeeklyReflectionSection.jsx';
import { WeeklyReviewPage } from '../pages/WeeklyReviewPage.jsx';
import { getCurrentWeekMonday, shiftDateString } from '../utils/weeklyReview.js';

const mockGet = vi.hoisted(() => vi.fn());
const mockPut = vi.hoisted(() => vi.fn());
const mockDelete = vi.hoisted(() => vi.fn());

vi.mock('../api/client.js', () => ({
  apiClient: {
    get: mockGet,
    put: mockPut,
    delete: mockDelete,
  },
}));

const weekStart = getCurrentWeekMonday();
const existingReflection = {
  id: 'reflection-1',
  weekStart,
  wins: 'Completed the phase 3 feature',
  challenges: 'Concurrent save edge cases',
  lessonsLearned: 'Test through the HTTP layer',
  improvements: 'Add more integration tests',
  weeklyRating: 3,
  createdAt: '2026-12-27T00:00:00.000Z',
  updatedAt: '2026-12-27T00:00:00.000Z',
};

function renderSection() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <WeeklyReflectionSection weekStart={weekStart} />
    </QueryClientProvider>,
  );
}

function mockEmpty() {
  mockGet.mockResolvedValue({ data: { data: null } });
}

function mockExisting() {
  mockGet.mockResolvedValue({ data: { data: existingReflection } });
}

describe('WeeklyReflectionSection', () => {
  beforeEach(async () => {
    mockGet.mockReset();
    mockPut.mockReset();
    mockDelete.mockReset();
    await i18n.changeLanguage('en');
  });

  afterEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('renders the empty state and all editors, rating, and save button when starting', async () => {
    mockEmpty();
    renderSection();

    expect(screen.getByText('Weekly Reflection')).toBeInTheDocument();
    expect(await screen.findByText('No reflection yet')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Start reflection' }));

    expect(screen.getByLabelText('Weekly Wins')).toBeInTheDocument();
    expect(screen.getByLabelText('Challenges')).toBeInTheDocument();
    expect(screen.getByLabelText('Lessons Learned')).toBeInTheDocument();
    expect(screen.getByLabelText('What to Improve')).toBeInTheDocument();
    expect(screen.getByText('Weekly Rating')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '5 out of 5' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save reflection' })).toBeInTheDocument();
    expect(screen.getByLabelText('Weekly Wins')).toHaveAttribute('maxlength', '2000');
  });

  it('creates a reflection with fields and rating', async () => {
    mockEmpty();
    const saved = { ...existingReflection, wins: 'Shipped reflection', weeklyRating: 5 };
    mockPut.mockResolvedValue({ data: { message: 'Saved', data: saved } });
    renderSection();

    fireEvent.click(await screen.findByRole('button', { name: 'Start reflection' }));
    fireEvent.change(screen.getByLabelText('Weekly Wins'), {
      target: { value: 'Shipped reflection' },
    });
    fireEvent.change(screen.getByLabelText('Challenges'), {
      target: { value: 'Testing' },
    });
    fireEvent.click(screen.getByRole('button', { name: '5 out of 5' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save reflection' }));

    await waitFor(() => {
      expect(mockPut).toHaveBeenCalledWith(
        '/weekly-review/reflection',
        {
          wins: 'Shipped reflection',
          challenges: 'Testing',
          lessonsLearned: '',
          improvements: '',
          weeklyRating: 5,
        },
        { params: { weekStart } },
      );
    });
    expect(await screen.findByText('Weekly reflection saved.')).toBeInTheDocument();
    expect(screen.getByText('Shipped reflection')).toBeInTheDocument();
  });

  it('loads an existing reflection and updates it', async () => {
    mockExisting();
    mockPut.mockResolvedValue({
      data: { message: 'Saved', data: { ...existingReflection, wins: 'Updated wins', weeklyRating: 4 } },
    });
    renderSection();

    expect(await screen.findByText('Completed the phase 3 feature')).toBeInTheDocument();
    expect(screen.getByText('Concurrent save edge cases')).toBeInTheDocument();
    expect(screen.getByText('Test through the HTTP layer')).toBeInTheDocument();
    expect(screen.getByText('Add more integration tests')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Start reflection' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Edit reflection' }));
    expect(screen.getByLabelText('Weekly Wins')).toHaveValue('Completed the phase 3 feature');
    expect(screen.getByRole('button', { name: '3 out of 5' })).toHaveAttribute('aria-pressed', 'true');

    fireEvent.change(screen.getByLabelText('Weekly Wins'), {
      target: { value: 'Updated wins' },
    });
    fireEvent.click(screen.getByRole('button', { name: '4 out of 5' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save reflection' }));

    await waitFor(() => {
      expect(mockPut).toHaveBeenCalledWith(
        '/weekly-review/reflection',
        {
          wins: 'Updated wins',
          challenges: 'Concurrent save edge cases',
          lessonsLearned: 'Test through the HTTP layer',
          improvements: 'Add more integration tests',
          weeklyRating: 4,
        },
        { params: { weekStart } },
      );
    });
    expect(await screen.findByText('Weekly reflection saved.')).toBeInTheDocument();
    expect(screen.getByText('Updated wins')).toBeInTheDocument();
  });

  it('requires confirmation before deleting and resets to empty state', async () => {
    mockExisting();
    mockDelete.mockResolvedValue({ data: { message: 'Deleted' } });
    renderSection();

    fireEvent.click(await screen.findByRole('button', { name: 'Delete reflection' }));
    expect(screen.getByText('Delete this weekly reflection?')).toBeInTheDocument();
    expect(mockDelete).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByText('Delete this weekly reflection?')).not.toBeInTheDocument();
    expect(mockDelete).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Delete reflection' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));

    await waitFor(() => {
      expect(mockDelete).toHaveBeenCalledWith('/weekly-review/reflection', {
        params: { weekStart },
      });
    });
    expect(await screen.findByText('Weekly reflection deleted.')).toBeInTheDocument();
    expect(await screen.findByText('No reflection yet')).toBeInTheDocument();
  });

  it('shows a loading state while fetching', async () => {
    mockGet.mockImplementation(() => new Promise(() => {}));
    renderSection();

    expect(screen.getByText('Loading reflection...')).toBeInTheDocument();
    expect(screen.queryByText('No reflection yet')).not.toBeInTheDocument();
  });

  it('shows a load error with retry', async () => {
    mockGet
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({ data: { data: null } });
    renderSection();

    expect(
      await screen.findByText('Unable to load your weekly reflection. Please try again.'),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('No reflection yet')).toBeInTheDocument();
  });

  it('shows a save error message', async () => {
    mockEmpty();
    mockPut.mockRejectedValue({
      response: { data: { message: 'Reflection too long' } },
    });
    renderSection();

    fireEvent.click(await screen.findByRole('button', { name: 'Start reflection' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save reflection' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Reflection too long');
  });

  it('shows a delete error message', async () => {
    mockExisting();
    mockDelete.mockRejectedValue(new Error('Network error'));
    renderSection();

    fireEvent.click(await screen.findByRole('button', { name: 'Delete reflection' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));
    expect(
      await screen.findByText('Unable to delete your weekly reflection. Please try again.'),
    ).toBeInTheDocument();
  });

  it('supports Khmer translations', async () => {
    await i18n.changeLanguage('km');
    mockEmpty();
    renderSection();

    expect(await screen.findByText('មិនទាន់មានការឆ្លុះបញ្ចាំង')).toBeInTheDocument();
    expect(screen.getByText('ការឆ្លុះបញ្ចាំងប្រចាំសប្តាហ៍')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'ចាប់ផ្ដើមឆ្លុះបញ្ចាំង' }));
    expect(screen.getByLabelText('ជោគជ័យប្រចាំសប្តាហ៍')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'រក្សាទុកការឆ្លុះបញ្ចាំង' })).toBeInTheDocument();
  });

  it('loads the reflection for the selected week on the Weekly Review page', async () => {
    const summary = {
      weekStart,
      weekEnd: shiftDateString(weekStart, 6),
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
    mockGet.mockImplementation((url) => {
      if (url === '/weekly-review/reflection') {
        return Promise.resolve({ data: { data: null } });
      }
      return Promise.resolve({ data: { data: summary } });
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/weekly-review']}>
          <WeeklyReviewPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(await screen.findByText('Weekly Reflection')).toBeInTheDocument();
    expect(await screen.findByText('No reflection yet')).toBeInTheDocument();
    expect(mockGet).toHaveBeenCalledWith('/weekly-review/reflection', {
      params: { weekStart },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Previous week' }));
    await waitFor(() => {
      expect(mockGet).toHaveBeenCalledWith('/weekly-review/reflection', {
        params: { weekStart: shiftDateString(weekStart, -7) },
      });
    });
  });
});
