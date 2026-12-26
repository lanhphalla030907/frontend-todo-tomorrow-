import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import i18n from '../i18n/index.js';
import { NotificationsPage } from '../pages/NotificationsPage.jsx';

const mockGet = vi.hoisted(() => vi.fn());
const mockPost = vi.hoisted(() => vi.fn());
const mockDelete = vi.hoisted(() => vi.fn());
const mockPatch = vi.hoisted(() => vi.fn());

vi.mock('../api/client.js', () => ({
  apiClient: {
    get: mockGet,
    post: mockPost,
    delete: mockDelete,
    patch: mockPatch,
  },
}));

function renderPage() {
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
        <NotificationsPage />
      </QueryClientProvider>,
    ),
  };
}

const baseSettings = {
  id: 'set-1',
  telegramLinked: false,
  telegramEnabled: false,
  pushEnabled: false,
  reminderMinutesBefore: 30,
  dailyReminderEnabled: true,
  dailyReminderTime: '20:00',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('NotificationsPage - Telegram linking', () => {
  beforeEach(() => {
    mockGet.mockReset();
    mockPost.mockReset();
    mockDelete.mockReset();
    mockPatch.mockReset();
    vi.useRealTimers();
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn().mockResolvedValue(undefined),
      },
    });
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it('generates a link token and shows deep link + expiry info', async () => {
    mockGet.mockResolvedValue({ data: { data: { ...baseSettings } } });
    mockPost.mockResolvedValue({
      data: {
        data: {
          token: 'tok-123',
          expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
        },
      },
    });

    renderPage();

    expect(await screen.findByText('Telegram Connection')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /generate link token/i }));

    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith('/notification-settings/telegram/link');
    });

    expect(await screen.findByText('tok-123')).toBeInTheDocument();
    expect(screen.getByText(/expires at/i)).toBeInTheDocument();

    const link = screen.getByRole('link', { name: /open telegram & connect/i });
    expect(link).toHaveAttribute('href', 'https://t.me/tommorow93_bot?start=tok-123');
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('copies the token to clipboard', async () => {
    mockGet.mockResolvedValue({ data: { data: { ...baseSettings } } });
    mockPost.mockResolvedValue({
      data: {
        data: {
          token: 'tok-copy',
          expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
        },
      },
    });

    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: /^generate link token$/i }));
    await screen.findByText('tok-copy');

    const copyBtn = screen.getByRole('button', { name: /copy linking token/i });
    fireEvent.click(copyBtn);

    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith('tok-copy');
    });
    expect(await screen.findByText('Copied')).toBeInTheDocument();
  });

  it('polls and shows connected state when telegramLinked becomes true', async () => {
    let linked = false;
    mockGet.mockImplementation(async () => ({
      data: { data: { ...baseSettings, telegramLinked: linked } },
    }));
    mockPost.mockResolvedValue({
      data: {
        data: {
          token: 'tok-poll',
          expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
        },
      },
    });

    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: /^generate link token$/i }));
    await screen.findByText('tok-poll');

    const callsBefore = mockGet.mock.calls.length;
    linked = true;

    await waitFor(
      () => {
        expect(screen.getByText(/telegram connected successfully/i)).toBeInTheDocument();
      },
      { timeout: 6000 },
    );

    expect(mockGet.mock.calls.length).toBeGreaterThan(callsBefore);
    expect(screen.getAllByText('Connected').length).toBeGreaterThan(0);
    await waitFor(() => {
      expect(screen.queryByText('tok-poll')).not.toBeInTheDocument();
    });
    expect(screen.queryByRole('link', { name: /open telegram & connect/i })).not.toBeInTheDocument();
  });

  it('shows expired state and clears token when token expires', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));

    mockGet.mockResolvedValue({ data: { data: { ...baseSettings } } });
    mockPost.mockResolvedValue({
      data: {
        data: {
          token: 'tok-expire',
          expiresAt: new Date('2026-01-01T00:10:00.000Z').toISOString(),
        },
      },
    });

    renderPage();
    await act(async () => {
      await Promise.resolve();
    });

    fireEvent.click(screen.getByRole('button', { name: /generate link token/i }));

    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByText('tok-expire')).toBeInTheDocument();

    await act(async () => {
      vi.advanceTimersByTime(10 * 60 * 1000 + 1000);
    });

    expect(screen.queryByText('tok-expire')).not.toBeInTheDocument();
    expect(screen.getByText(/linking token expired/i)).toBeInTheDocument();
  });

  it('confirms before disconnecting and updates UI after success', async () => {
    mockGet.mockResolvedValue({
      data: { data: { ...baseSettings, telegramLinked: true, telegramEnabled: true } },
    });
    mockDelete.mockResolvedValue({ data: { message: 'ok' } });

    renderPage();

    const disconnectBtn = await screen.findByRole('button', { name: /^disconnect telegram$/i });
    fireEvent.click(disconnectBtn);

    expect(screen.getByText(/disconnect telegram\?/i)).toBeInTheDocument();
    expect(mockDelete).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /yes, disconnect/i }));

    await waitFor(() => {
      expect(mockDelete).toHaveBeenCalledWith('/notification-settings/telegram');
    });
  });

  it('cancels disconnect confirmation without calling API', async () => {
    mockGet.mockResolvedValue({
      data: { data: { ...baseSettings, telegramLinked: true } },
    });

    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: /^disconnect telegram$/i }));
    expect(screen.getByText(/disconnect telegram\?/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^cancel$/i }));

    await waitFor(() => {
      expect(screen.queryByText(/disconnect telegram\?/i)).not.toBeInTheDocument();
    });
    expect(mockDelete).not.toHaveBeenCalled();
  });

  it('stops polling after canceling the link flow', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));

    mockGet.mockResolvedValue({ data: { data: { ...baseSettings } } });
    mockPost.mockResolvedValue({
      data: {
        data: {
          token: 'tok-cancel',
          expiresAt: new Date('2026-01-01T00:10:00.000Z').toISOString(),
        },
      },
    });

    renderPage();
    await act(async () => {
      await Promise.resolve();
    });

    fireEvent.click(screen.getByRole('button', { name: /^generate link token$/i }));
    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByText('tok-cancel')).toBeInTheDocument();
    const callsAfterGenerate = mockGet.mock.calls.length;

    fireEvent.click(screen.getByRole('button', { name: /^cancel$/i }));
    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.queryByText('tok-cancel')).not.toBeInTheDocument();

    await act(async () => {
      vi.advanceTimersByTime(15000);
      await Promise.resolve();
    });

    expect(mockGet.mock.calls.length).toBe(callsAfterGenerate);
  });

  it('shows an error when token generation fails', async () => {
    mockGet.mockResolvedValue({ data: { data: { ...baseSettings } } });
    mockPost.mockRejectedValue(new Error('network'));

    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: /^generate link token$/i }));

    expect(await screen.findByText(/could not generate a telegram link token/i)).toBeInTheDocument();
  });
});

describe('NotificationsPage - Daily Incomplete Task Reminder', () => {
  beforeEach(() => {
    mockGet.mockReset();
    mockPost.mockReset();
    mockDelete.mockReset();
    mockPatch.mockReset();
  });

  it('loads daily reminder settings and displays timezone', async () => {
    mockGet.mockResolvedValue({
      data: {
        data: {
          ...baseSettings,
          telegramLinked: true,
          telegramEnabled: true,
          dailyReminderEnabled: true,
          dailyReminderTime: '21:15',
        },
      },
    });

    renderPage();

    const timeInput = await screen.findByLabelText(/reminder time/i);
    await waitFor(() => {
      expect(timeInput).toHaveValue('21:15');
      expect(timeInput).not.toBeDisabled();
    });
    const toggle = screen.getByRole('switch', {
      name: /enable daily incomplete task reminder/i,
    });
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByText(/asia\/phnom_penh \(utc\+7\)/i)).toBeInTheDocument();
  });

  it('disables time input when the daily reminder toggle is turned off', async () => {
    mockGet.mockResolvedValue({
      data: {
        data: {
          ...baseSettings,
          telegramLinked: true,
          telegramEnabled: true,
        },
      },
    });

    renderPage();

    const toggle = await screen.findByRole('switch', {
      name: /enable daily incomplete task reminder/i,
    });
    const timeInput = screen.getByLabelText(/reminder time/i);
    await waitFor(() => {
      expect(timeInput).not.toBeDisabled();
    });

    fireEvent.click(toggle);

    expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(timeInput).toBeDisabled();
  });

  it('disables save and avoids API call when values are unchanged', async () => {
    mockGet.mockResolvedValue({
      data: {
        data: {
          ...baseSettings,
          telegramLinked: true,
          telegramEnabled: true,
        },
      },
    });

    renderPage();

    await screen.findByRole('switch', {
      name: /enable daily incomplete task reminder/i,
    });
    const saveButton = screen.getByRole('button', { name: /save changes/i });
    expect(saveButton).toBeDisabled();

    fireEvent.click(saveButton);
    expect(mockPatch).not.toHaveBeenCalled();
  });

  it('saves updated daily reminder settings and displays success feedback', async () => {
    mockGet.mockResolvedValue({
      data: {
        data: {
          ...baseSettings,
          telegramLinked: true,
          telegramEnabled: true,
          dailyReminderEnabled: true,
          dailyReminderTime: '20:00',
        },
      },
    });
    mockPatch.mockResolvedValue({
      data: {
        data: {
          ...baseSettings,
          telegramLinked: true,
          telegramEnabled: true,
          dailyReminderEnabled: true,
          dailyReminderTime: '19:30',
        },
      },
    });

    renderPage();

    const timeInput = await screen.findByLabelText(/reminder time/i);
    fireEvent.change(timeInput, { target: { value: '19:30' } });

    const saveButton = screen.getByRole('button', { name: /save changes/i });
    expect(saveButton).not.toBeDisabled();
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(mockPatch).toHaveBeenCalledWith('/notification-settings', {
        dailyReminderEnabled: true,
        dailyReminderTime: '19:30',
      });
    });

    expect(
      await screen.findByText(/daily reminder settings saved/i),
    ).toBeInTheDocument();
  });

  it('shows error feedback when saving daily reminder settings fails', async () => {
    mockGet.mockResolvedValue({
      data: {
        data: {
          ...baseSettings,
          telegramLinked: true,
          telegramEnabled: true,
        },
      },
    });
    mockPatch.mockRejectedValue(new Error('server error'));

    renderPage();

    const toggle = await screen.findByRole('switch', {
      name: /enable daily incomplete task reminder/i,
    });
    await waitFor(() => {
      expect(toggle).not.toBeDisabled();
    });
    fireEvent.click(toggle);
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));

    expect(
      await screen.findByText(/could not save daily reminder settings/i),
    ).toBeInTheDocument();
  });

  it('shows disconnected guidance when Telegram is not linked', async () => {
    mockGet.mockResolvedValue({
      data: {
        data: {
          ...baseSettings,
          telegramLinked: false,
          telegramEnabled: false,
        },
      },
    });

    renderPage();

    expect(
      await screen.findByText(
        /link your telegram account below and enable telegram reminders/i,
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByText('Not connected').length).toBeGreaterThanOrEqual(2);
  });

  it('disables Save and prevents PATCH when reminder time is empty', async () => {
    mockGet.mockResolvedValue({
      data: {
        data: {
          ...baseSettings,
          telegramLinked: true,
          telegramEnabled: true,
          dailyReminderEnabled: true,
          dailyReminderTime: '20:00',
        },
      },
    });

    renderPage();

    const timeInput = await screen.findByLabelText(/reminder time/i);
    await waitFor(() => {
      expect(timeInput).not.toBeDisabled();
    });

    fireEvent.change(timeInput, { target: { value: '' } });

    const saveButton = screen.getByRole('button', { name: /save changes/i });
    expect(saveButton).toBeDisabled();

    fireEvent.click(saveButton);
    expect(mockPatch).not.toHaveBeenCalled();
  });

  it('renders Khmer translations for the Daily Reminder section when language is km', async () => {
    const previousLanguage = i18n.resolvedLanguage || i18n.language || 'en';
    await act(async () => {
      await i18n.changeLanguage('km');
    });

    try {
      mockGet.mockResolvedValue({
        data: {
          data: {
            ...baseSettings,
            telegramLinked: false,
            telegramEnabled: false,
          },
        },
      });

      renderPage();

      expect(
        (
          await screen.findAllByText('ការរំលឹកកិច្ចការមិនទាន់បញ្ចប់ប្រចាំថ្ងៃ')
        ).length,
      ).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('ម៉ោងរំលឹក')).toBeInTheDocument();
      expect(
        screen.getByText('តំបន់ម៉ោង៖ Asia/Phnom_Penh (UTC+7)'),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'រក្សាទុកការផ្លាស់ប្តូរ' }),
      ).toBeInTheDocument();
      expect(
        screen.getAllByText('មិនទាន់បានភ្ជាប់').length,
      ).toBeGreaterThanOrEqual(2);
    } finally {
      await act(async () => {
        await i18n.changeLanguage(previousLanguage);
      });
    }
  });
});
