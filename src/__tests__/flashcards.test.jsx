import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import i18n from '../i18n/index.js';
import { FlashcardDetailPage } from '../pages/FlashcardDetailPage.jsx';
import { FlashcardsPage } from '../pages/FlashcardsPage.jsx';
import { FlashcardReviewPage } from '../pages/FlashcardReviewPage.jsx';
import { NotificationsPage } from '../pages/NotificationsPage.jsx';
import { isTypingTarget } from '../utils/flashcards.js';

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

function renderWithProviders(ui, initialEntries = ['/flashcards']) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return {
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
      </QueryClientProvider>,
    ),
  };
}

const sampleCard = {
  id: 'card-1',
  question: 'What is HTTP 409?',
  answer: 'Conflict status code',
  category: 'PROGRAMMING',
  tags: ['http', 'api'],
  state: 'NEW',
  easeFactor: 2.5,
  intervalDays: 0,
  repetitions: 0,
  lapses: 0,
  learningStep: 0,
  dueAt: '2026-12-27T02:00:00.000Z',
  lastReviewedAt: null,
  noteId: 'note-1',
  note: { id: 'note-1', title: 'HTTP Notes', category: 'PROGRAMMING' },
};

const sampleStats = {
  totalCards: 10,
  newCount: 4,
  learningCount: 2,
  reviewCount: 4,
  dueCount: 3,
  overdueCount: 1,
  reviewedToday: 5,
  totalLapses: 2,
};

describe('Flashcards Frontend', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    mockGet.mockReset();
    mockPost.mockReset();
    mockPatch.mockReset();
    mockDelete.mockReset();
    await i18n.changeLanguage('en');
  });

  afterEach(async () => {
    await i18n.changeLanguage('en');
  });

  describe('FlashcardsPage', () => {
    function setupListMocks(cards = [sampleCard]) {
      mockGet.mockImplementation((url) => {
        if (url === '/flashcards/stats') {
          return Promise.resolve({ data: { data: sampleStats } });
        }
        if (url === '/flashcards/tags') {
          return Promise.resolve({ data: { data: ['http', 'api'] } });
        }
        if (url === '/flashcards/due') {
          return Promise.resolve({
            data: {
              data: cards,
              pagination: { page: 1, limit: 5, total: cards.length, totalPages: 1 },
            },
          });
        }
        if (url === '/notes') {
          return Promise.resolve({
            data: {
              data: [{ id: 'note-1', title: 'HTTP Notes' }],
            },
          });
        }
        return Promise.resolve({
          data: {
            data: cards,
            pagination: { page: 1, limit: 10, total: cards.length, totalPages: 1 },
          },
        });
      });
    }

    it('renders flashcard stats, list, search, and Start Reviewing action', async () => {
      setupListMocks();
      renderWithProviders(<FlashcardsPage />);

      expect(await screen.findAllByText('What is HTTP 409?')).not.toHaveLength(0);
      expect(screen.getByText('Start Reviewing')).toBeInTheDocument();
      expect(screen.getByText('10')).toBeInTheDocument();
      expect(screen.getByText('HTTP Notes')).toBeInTheDocument();
    });

    it('supports search and state/category/tag filtering', async () => {
      setupListMocks();
      renderWithProviders(<FlashcardsPage />);

      await screen.findAllByText('What is HTTP 409?');

      fireEvent.change(
        screen.getByPlaceholderText('Search question or answer...'),
        { target: { value: 'HTTP' } },
      );
      fireEvent.change(screen.getByLabelText('All states'), {
        target: { value: 'REVIEW' },
      });
      fireEvent.change(screen.getByLabelText('All categories'), {
        target: { value: 'PROGRAMMING' },
      });

      await waitFor(() => {
        const listCalls = mockGet.mock.calls.filter(
          (call) => call[0] === '/flashcards',
        );
        expect(
          listCalls.some(
            (call) =>
              call[1]?.params?.search === 'HTTP' &&
              call[1]?.params?.state === 'REVIEW' &&
              call[1]?.params?.category === 'PROGRAMMING',
          ),
        ).toBe(true);
      });
    });

    it('validates and creates a flashcard via modal', async () => {
      setupListMocks([]);
      mockPost.mockResolvedValue({ data: { data: sampleCard } });

      renderWithProviders(<FlashcardsPage />);
      await screen.findByText('No flashcards yet');

      fireEvent.click(screen.getByRole('button', { name: /New Flashcard/i }));

      // Submit empty form shows validation errors
      fireEvent.click(screen.getByRole('button', { name: 'Create flashcard' }));
      expect(await screen.findByText('Question is required.')).toBeInTheDocument();
      expect(screen.getByText('Answer is required.')).toBeInTheDocument();
      expect(mockPost).not.toHaveBeenCalled();

      fireEvent.change(screen.getByLabelText('Question'), {
        target: { value: 'What is ACID?' },
      });
      fireEvent.change(screen.getByLabelText('Answer'), {
        target: { value: 'Atomicity, Consistency, Isolation, Durability' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Create flashcard' }));

      await waitFor(() => {
        expect(mockPost).toHaveBeenCalledWith(
          '/flashcards',
          expect.objectContaining({
            question: 'What is ACID?',
            answer: 'Atomicity, Consistency, Isolation, Durability',
          }),
        );
      });
    });

    it('shows error banner when loading fails', async () => {
      mockGet.mockRejectedValue(new Error('Network error'));
      renderWithProviders(<FlashcardsPage />);

      expect(
        await screen.findByText('Unable to load flashcards. Please try again.'),
      ).toBeInTheDocument();
    });

    it('renders Khmer translations properly', async () => {
      await i18n.changeLanguage('km');
      setupListMocks();
      renderWithProviders(<FlashcardsPage />);

      expect(await screen.findByText('ចាប់ផ្តើមរំលឹក')).toBeInTheDocument();
      expect(screen.getByText('ប័ណ្ណចងចាំ')).toBeInTheDocument();
    });
  });

  describe('FlashcardReviewPage', () => {
    it('shows empty state when no cards are due', async () => {
      mockGet.mockResolvedValue({
        data: {
          data: [],
          pagination: { page: 1, limit: 50, total: 0, totalPages: 0 },
        },
      });

      renderWithProviders(<FlashcardReviewPage />, ['/flashcards/review']);

      expect(await screen.findByText('All caught up!')).toBeInTheDocument();
    });

    it('flips card, shows interval previews, submits rating, prevents double submission, and completes session', async () => {
      mockGet
        .mockResolvedValueOnce({
          data: {
            data: [sampleCard],
            pagination: { page: 1, limit: 50, total: 1, totalPages: 1 },
          },
        })
        .mockResolvedValueOnce({
          data: {
            data: [],
            pagination: { page: 1, limit: 50, total: 0, totalPages: 0 },
          },
        });

      let resolveReview;
      mockPost.mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveReview = resolve;
          }),
      );

      renderWithProviders(<FlashcardReviewPage />, ['/flashcards/review']);

      expect(await screen.findByText('What is HTTP 409?')).toBeInTheDocument();
      // Answer hidden and rating buttons not rendered before reveal
      expect(screen.queryByText('Conflict status code')).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Again/i })).not.toBeInTheDocument();

      // Reveal answer
      fireEvent.click(screen.getByRole('button', { name: /Show Answer/i }));
      expect(await screen.findByText('Conflict status code')).toBeInTheDocument();

      const goodBtn = screen.getByRole('button', { name: /Good/i });
      expect(goodBtn).toHaveTextContent('10m');
      expect(screen.getByRole('button', { name: /Easy/i })).toHaveTextContent('4d');

      // Double click should only trigger one submission
      fireEvent.click(goodBtn);
      fireEvent.click(goodBtn);

      await waitFor(() => {
        expect(mockPost).toHaveBeenCalledTimes(1);
      });
      expect(mockPost).toHaveBeenCalledWith('/flashcards/card-1/review', {
        rating: 'GOOD',
      });

      resolveReview({
        data: { data: { flashcard: { ...sampleCard, state: 'LEARNING' } } },
      });

      expect(await screen.findByText('Session complete!')).toBeInTheDocument();
    });

    it('supports Space to reveal and 1-4 keyboard shortcuts, ignoring typing targets', async () => {
      mockGet.mockResolvedValue({
        data: {
          data: [sampleCard],
          pagination: { page: 1, limit: 50, total: 1, totalPages: 1 },
        },
      });
      mockPost.mockResolvedValue({
        data: { data: { flashcard: { ...sampleCard, state: 'REVIEW' } } },
      });

      renderWithProviders(<FlashcardReviewPage />, ['/flashcards/review']);
      await screen.findByText('What is HTTP 409?');

      fireEvent.keyDown(window, { code: 'Space' });
      expect(await screen.findByText('Conflict status code')).toBeInTheDocument();

      fireEvent.keyDown(window, { key: '4' });
      await waitFor(() => {
        expect(mockPost).toHaveBeenCalledWith('/flashcards/card-1/review', {
          rating: 'EASY',
        });
      });

      const input = document.createElement('input');
      const textarea = document.createElement('textarea');
      expect(isTypingTarget(input)).toBe(true);
      expect(isTypingTarget(textarea)).toBe(true);
    });
  });

  describe('NotificationsPage flashcard reminder settings', () => {
    it('updates flashcardReminderEnabled and flashcardReminderTime independently', async () => {
      mockGet.mockResolvedValue({
        data: {
          data: {
            id: 'set-1',
            telegramLinked: true,
            telegramEnabled: true,
            pushEnabled: false,
            reminderMinutesBefore: 30,
            dailyReminderEnabled: true,
            dailyReminderTime: '20:00',
            flashcardReminderEnabled: true,
            flashcardReminderTime: '09:00',
          },
        },
      });
      mockPatch.mockResolvedValue({
        data: {
          data: {
            id: 'set-1',
            telegramLinked: true,
            telegramEnabled: true,
            pushEnabled: false,
            reminderMinutesBefore: 30,
            dailyReminderEnabled: true,
            dailyReminderTime: '20:00',
            flashcardReminderEnabled: false,
            flashcardReminderTime: '08:30',
          },
        },
      });

      renderWithProviders(<NotificationsPage />, ['/notifications']);

      const toggle = await screen.findByRole('switch', {
        name: 'Toggle daily flashcard reminders',
      });
      const timeInput = screen.getByLabelText('Flashcard review time', {
        selector: '#flashcard-reminder-time',
      });

      fireEvent.change(timeInput, { target: { value: '08:30' } });
      fireEvent.click(toggle);

      fireEvent.click(screen.getByRole('button', { name: 'Save reminder' }));

      await waitFor(() => {
        expect(mockPatch).toHaveBeenCalledWith('/notification-settings', {
          flashcardReminderEnabled: false,
          flashcardReminderTime: '08:30',
        });
      });
      expect(
        await screen.findByText('Flashcard reminder settings saved.'),
      ).toBeInTheDocument();
    });
  });

  describe('FlashcardDetailPage review history', () => {
    function renderDetail() {
      return renderWithProviders(
        <Routes>
          <Route path="/flashcards/:id" element={<FlashcardDetailPage />} />
        </Routes>,
        ['/flashcards/card-1'],
      );
    }

    it('renders review history entries with rating, state transition, interval, and pagination', async () => {
      mockGet.mockImplementation((url, config) => {
        if (url === '/flashcards/card-1') {
          return Promise.resolve({ data: { data: sampleCard } });
        }
        if (url === '/flashcards/tags') {
          return Promise.resolve({ data: { data: ['http'] } });
        }
        if (url === '/flashcards/card-1/history') {
          const page = config?.params?.page ?? 1;
          return Promise.resolve({
            data: {
              data: [
                {
                  id: `log-${page}`,
                  rating: page === 1 ? 'GOOD' : 'EASY',
                  previousState: 'LEARNING',
                  nextState: 'REVIEW',
                  previousEase: 2.5,
                  nextEase: page === 1 ? 2.5 : 2.6,
                  previousInterval: 0,
                  nextInterval: page === 1 ? 1 : 4,
                  reviewedAt: '2026-12-27T03:00:00.000Z',
                  localDate: '2026-12-27',
                },
              ],
              pagination: { page, limit: 10, total: 11, totalPages: 2 },
            },
          });
        }
        return Promise.resolve({ data: { data: [] } });
      });

      renderDetail();

      expect(await screen.findByText('Good')).toBeInTheDocument();
      expect(screen.getByText('Learning → Review')).toBeInTheDocument();
      expect(screen.getByText('Interval: 0d → 1d')).toBeInTheDocument();
      expect(screen.getByText('Ease: 2.50 → 2.50')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      expect(await screen.findByText('Easy')).toBeInTheDocument();
      expect(screen.getByText('Interval: 0d → 4d')).toBeInTheDocument();
    });

    it('renders empty history state when card has no reviews', async () => {
      mockGet.mockImplementation((url) => {
        if (url === '/flashcards/card-1') {
          return Promise.resolve({ data: { data: sampleCard } });
        }
        if (url === '/flashcards/tags') {
          return Promise.resolve({ data: { data: [] } });
        }
        if (url === '/flashcards/card-1/history') {
          return Promise.resolve({
            data: {
              data: [],
              pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
            },
          });
        }
        return Promise.resolve({ data: { data: [] } });
      });

      renderDetail();

      expect(
        await screen.findByText('No reviews recorded for this flashcard yet.'),
      ).toBeInTheDocument();
    });

    it('renders error state when review history request fails', async () => {
      mockGet.mockImplementation((url) => {
        if (url === '/flashcards/card-1') {
          return Promise.resolve({ data: { data: sampleCard } });
        }
        if (url === '/flashcards/tags') {
          return Promise.resolve({ data: { data: [] } });
        }
        if (url === '/flashcards/card-1/history') {
          return Promise.reject(new Error('History error'));
        }
        return Promise.resolve({ data: { data: [] } });
      });

      renderDetail();

      expect(
        await screen.findByText('Unable to load review history. Please try again.'),
      ).toBeInTheDocument();
    });
  });
});
