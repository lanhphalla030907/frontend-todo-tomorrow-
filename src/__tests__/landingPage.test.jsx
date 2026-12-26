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
  it('renders public landing page with hero, features, steps, telegram, showcase, and footer for guests', async () => {
    mockPost.mockRejectedValueOnce(new Error('no session'));
    renderLanding();

    await waitFor(() => {
      expect(screen.getByText('Plan Today.')).toBeInTheDocument();
    });

    expect(screen.getByText('Be Ready for Tomorrow.')).toBeInTheDocument();
    expect(screen.getByText('Everything You Need to Stay Organized')).toBeInTheDocument();
    expect(screen.getByText('Get Started in Three Simple Steps')).toBeInTheDocument();
    expect(
      screen.getByText('Your Tasks. Your Telegram. Never Miss a Reminder.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Make Tomorrow Easier, Starting Today.')).toBeInTheDocument();
    expect(screen.getByText("Get Started — It's Free")).toBeInTheDocument();
    expect(screen.getAllByText('Login').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Illustrative preview').length).toBeGreaterThan(0);
  });

  it('shows Go to Dashboard CTA when user is authenticated', async () => {
    mockPost.mockResolvedValueOnce({ data: { accessToken: 'tok' } });
    mockGet.mockResolvedValueOnce({
      data: { user: { id: 1, name: 'Alex', email: 'alex@example.com' } },
    });

    renderLanding();

    await waitFor(() => {
      expect(screen.getAllByText('Go to Dashboard').length).toBeGreaterThanOrEqual(2);
    });

    expect(screen.queryByText("Get Started — It's Free")).not.toBeInTheDocument();
  });

  it('switches product preview tabs cleanly', async () => {
    mockPost.mockRejectedValueOnce(new Error('no session'));
    renderLanding();

    await waitFor(() => {
      expect(screen.getByRole('tab', { name: 'Dashboard' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });

    fireEvent.click(screen.getByRole('tab', { name: 'Tasks' }));
    expect(screen.getByRole('tab', { name: 'Tasks' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText("Review tomorrow's priorities")).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Calendar' }));
    expect(screen.getByText('December 2026')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Notes' }));
    expect(screen.getByText('Weekly Planning Notes')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Notifications' }));
    expect(screen.getByText('Reminder Preferences')).toBeInTheDocument();
  });

  it('supports switching language to Khmer', async () => {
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
});
