import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import i18n from '../i18n/index.js';
import { AuthProvider } from '../context/AuthContext.jsx';
import { LandingPage } from '../pages/LandingPage.jsx';

const mockGet = vi.hoisted(() => vi.fn());
const mockPost = vi.hoisted(() => vi.fn());
const mockSetAccessToken = vi.hoisted(() => vi.fn());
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

const POSITIONING =
  'Tomorrow is your personal productivity workspace. Plan tasks, organize knowledge, build habits, stay focused, track learning progress, and reflect on your growth — all in one place.';

function renderLanding(initialEntry = '/') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<div>Login Page Probe</div>} />
          <Route path="/register" element={<div>Register Page Probe</div>} />
          <Route path="/dashboard" element={<div>Dashboard Page Probe</div>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

beforeEach(async () => {
  mockGet.mockReset();
  mockPost.mockReset();
  mockSetAccessToken.mockReset();
  mockRefreshAccessToken.mockClear();
  window.localStorage.clear();
  await act(async () => {
    await i18n.changeLanguage('en');
  });
});

afterEach(() => {
  cleanup();
});

describe('LandingPage', () => {
  it('renders all nine public sections with exact tagline and positioning for guests', async () => {
    mockPost.mockRejectedValueOnce(new Error('no session'));
    renderLanding();

    await waitFor(() => {
      expect(screen.getByText('Plan Today.')).toBeInTheDocument();
    });

    // Hero + exact product identity
    expect(screen.getByText('Be Ready for Tomorrow.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Plan Today. Be Ready for Tomorrow.' })).toBeInTheDocument();
    expect(screen.getByText(POSITIONING)).toBeInTheDocument();
    expect(screen.getAllByText("Get Started — It's Free").length).toBeGreaterThan(0);
    expect(screen.getByText('Explore Features')).toBeInTheDocument();

    // Product introduction + grouped core features
    expect(screen.getByText('Everything for your day, and your growth, in one place')).toBeInTheDocument();
    expect(screen.getByText('Everything You Need to Stay Organized')).toBeInTheDocument();
    expect(screen.getByText('PLAN')).toBeInTheDocument();
    expect(screen.getByText('BUILD')).toBeInTheDocument();
    expect(screen.getByText('LEARN & REFLECT')).toBeInTheDocument();
    expect(screen.getByText('STAY ON TRACK')).toBeInTheDocument();
    expect(screen.getByText('Habit Tracker')).toBeInTheDocument();
    expect(screen.getByText('Focus Mode / Pomodoro')).toBeInTheDocument();
    expect(screen.getByText('Flashcards / Spaced Repetition')).toBeInTheDocument();
    expect(screen.getAllByText('Weekly Review').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Weekly Reflection').length).toBeGreaterThan(0);
    expect(screen.getByText('Productivity Dashboard & Statistics')).toBeInTheDocument();

    // Workflow
    expect(screen.getByText('From Daily Plan to Weekly Growth')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Plan' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Execute' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Learn' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Review' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Improve' })).toBeInTheDocument();

    // Telegram + final CTA + footer
    expect(screen.getByText('Your Workspace, Delivered to Telegram')).toBeInTheDocument();
    expect(screen.getByText('Daily incomplete-task reminders')).toBeInTheDocument();
    expect(screen.getByText('Focus session completion')).toBeInTheDocument();
    expect(screen.getByText('Daily flashcard reminders')).toBeInTheDocument();
    expect(screen.getByText('Make Tomorrow Easier, Starting Today.')).toBeInTheDocument();
    expect(screen.getAllByText('Login').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Illustrative preview').length).toBeGreaterThan(0);

    // No unimplemented claims
    expect(screen.queryByText('Push Notifications')).not.toBeInTheDocument();
    expect(screen.queryByText(/Weekly Reports/i)).not.toBeInTheDocument();
  });

  it('shows Go to Dashboard CTAs when user is authenticated', async () => {
    mockPost.mockResolvedValueOnce({ data: { accessToken: 'tok' } });
    mockGet.mockResolvedValueOnce({
      data: { user: { id: 1, name: 'Alex', email: 'alex@example.com' } },
    });

    renderLanding();

    await waitFor(() => {
      expect(screen.getAllByText('Go to Dashboard').length).toBeGreaterThanOrEqual(3);
    });

    expect(screen.queryByText("Get Started — It's Free")).not.toBeInTheDocument();
    expect(screen.queryByText('Create Your Free Account')).not.toBeInTheDocument();
  });

  it('renders all ten product preview tabs and functional task filtering', async () => {
    mockPost.mockRejectedValueOnce(new Error('no session'));
    renderLanding();

    await waitFor(() => {
      expect(screen.getByRole('tab', { name: 'Dashboard' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });

    const expectedTabs = [
      'Dashboard',
      'Tasks',
      'Calendar',
      'Notes',
      'Habits',
      'Focus',
      'Flashcards',
      'Weekly Review',
      'Weekly Reflection',
      'Notifications',
    ];
    expect(expectedTabs.map((name) => screen.getByRole('tab', { name }))).toHaveLength(10);

    fireEvent.click(screen.getByRole('tab', { name: 'Tasks' }));
    expect(screen.getByText("Review tomorrow's priorities")).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Completed' }));
    expect(screen.getByText('Prepare weekly meeting notes')).toBeInTheDocument();
    expect(screen.queryByText("Review tomorrow's priorities")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Calendar' }));
    expect(screen.getByText('December 2026')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Notes' }));
    expect(screen.getByText('Weekly Planning Notes')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Habits' }));
    expect(screen.getByText('12-day streak')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Focus' }));
    expect(screen.getByText('25:00')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Flashcards' }));
    expect(screen.getByText('What does SM-2 scheduling optimize?')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Weekly Review' }));
    expect(screen.getByText('18 / 24')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Weekly Reflection' }));
    expect(screen.getByText('Shipped the weekly review and reflection flow.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Notifications' }));
    expect(screen.getByText('Reminder Preferences')).toBeInTheDocument();
    expect(screen.queryByText('Web Push Preference')).not.toBeInTheDocument();

    // Roving keyboard navigation between tabs
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Notifications' }), { key: 'Home' });
    expect(screen.getByRole('tab', { name: 'Dashboard' })).toHaveAttribute('aria-selected', 'true');
  });

  it('supports switching language to Khmer with full localized copy', async () => {
    mockPost.mockRejectedValueOnce(new Error('no session'));
    renderLanding();

    await waitFor(() => {
      expect(screen.getByText('Plan Today.')).toBeInTheDocument();
    });

    await act(async () => {
      await i18n.changeLanguage('km');
    });

    expect(screen.getByText('រៀបចំផែនការថ្ងៃនេះ។')).toBeInTheDocument();
    expect(screen.getByText('ត្រៀមខ្លួនសម្រាប់ថ្ងៃស្អែក។')).toBeInTheDocument();
    expect(screen.getByText('ចាប់ផ្តើម — ឥតគិតថ្លៃ')).toBeInTheDocument();
    expect(screen.getAllByText(/Tomorrow ជាកន្លែងធ្វើការផលិតភាពផ្ទាល់ខ្លួន/).length).toBeGreaterThan(0);
    expect(document.documentElement.lang).toBe('km');
    expect(screen.queryByText(/landing\.[a-zA-Z]/)).not.toBeInTheDocument();
  });

  it('navigates to login when clicking the login CTA', async () => {
    mockPost.mockRejectedValueOnce(new Error('no session'));
    renderLanding();

    await waitFor(() => {
      expect(screen.getByText('Plan Today.')).toBeInTheDocument();
    });

    const loginLinks = screen.getAllByRole('link', { name: 'Login' });
    fireEvent.click(loginLinks[0]);

    await waitFor(() => {
      expect(screen.getByText('Login Page Probe')).toBeInTheDocument();
    });
  });

  it('closes the mobile menu on Escape and keeps interactive elements unnested', async () => {
    mockPost.mockRejectedValueOnce(new Error('no session'));
    const { container } = renderLanding();

    await waitFor(() => {
      expect(screen.getByText('Plan Today.')).toBeInTheDocument();
    });

    expect(container.querySelectorAll('a button, button a, a a')).toHaveLength(0);

    const menuButton = screen.getByRole('button', { name: 'Open menu' });
    fireEvent.click(menuButton);
    expect(menuButton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('navigation', { name: 'Mobile navigation' })).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('navigation', { name: 'Mobile navigation' })).not.toBeInTheDocument();
    expect(menuButton).toHaveFocus();
  });
});
