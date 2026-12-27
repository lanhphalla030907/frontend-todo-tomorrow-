import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import i18n from '../i18n/index.js';
import { AuthProvider } from '../context/AuthContext.jsx';
import { LandingPage } from '../pages/LandingPage.jsx';

const indexHtml = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
const indexCss = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8');

const mockPost = vi.hoisted(() => vi.fn());

vi.mock('../api/client.js', () => ({
  apiClient: { get: vi.fn(), post: mockPost },
  setAccessToken: vi.fn(),
  getAccessToken: vi.fn(() => null),
  refreshAccessToken: vi.fn(async () => {
    await mockPost('/auth/refresh', {}, { _skipAuthRefresh: true });
    throw new Error('no session');
  }),
}));

const originalMatchMedia = window.matchMedia;

function renderLanding() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <AuthProvider>
        <LandingPage />
      </AuthProvider>
    </MemoryRouter>,
  );
}

beforeEach(async () => {
  mockPost.mockReset();
  mockPost.mockRejectedValue(new Error('no session'));
  window.localStorage.clear();
  await act(async () => {
    await i18n.changeLanguage('en');
  });
});

afterEach(() => {
  window.matchMedia = originalMatchMedia;
  cleanup();
});

describe('Landing page accessibility, responsive structure, and SEO', () => {
  it('resolves every in-page anchor and offsets section headings below the sticky navbar', async () => {
    const { container } = renderLanding();
    await waitFor(() => {
      expect(screen.getByText('Plan Today.')).toBeInTheDocument();
    });

    const anchors = [...container.querySelectorAll('a[href^="#"]')];
    expect(anchors.length).toBeGreaterThan(5);
    anchors.forEach((anchor) => {
      const targetId = anchor.getAttribute('href').slice(1);
      expect(document.getElementById(targetId)).not.toBeNull();
    });

    ['home', 'introduction', 'features', 'how-it-works', 'telegram', 'about'].forEach((id) => {
      expect(document.getElementById(id)).toHaveClass('scroll-mt-20');
    });
  });

  it('uses responsive breakpoints for 375px, 768px, and 1440px layouts', async () => {
    const { container } = renderLanding();
    await waitFor(() => {
      expect(screen.getByText('Plan Today.')).toBeInTheDocument();
    });

    const html = container.innerHTML;
    // Mobile-first single column, tablet multi-column, desktop full split/5-step layouts
    expect(html).toContain('grid-cols-1');
    expect(html).toContain('sm:grid-cols-2');
    expect(html).toContain('md:grid-cols-');
    expect(html).toContain('lg:grid-cols-5');
    expect(html).toContain('flex-col sm:flex-row');
    expect(html).toContain('lg:col-span-6');
    expect(html).toContain('px-4 sm:px-6 lg:px-8');
    expect(html).toContain('lg:hidden');
    expect(html).toContain('hidden lg:flex');

    // Consistent max-width containers and horizontal overflow protection
    const containers = container.querySelectorAll('.max-w-6xl');
    expect(containers.length).toBeGreaterThanOrEqual(9);
    expect(container.querySelector('.landing-page')).toHaveClass('overflow-x-clip');
  });

  it('respects prefers-reduced-motion in both CSS and reveal behavior', async () => {
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));

    const { container } = renderLanding();
    await waitFor(() => {
      expect(screen.getByText('Plan Today.')).toBeInTheDocument();
    });

    const reveals = container.querySelectorAll('.reveal-section');
    expect(reveals.length).toBeGreaterThan(10);
    reveals.forEach((node) => expect(node).toHaveClass('is-visible'));

    expect(indexCss).toContain('@media (prefers-reduced-motion: reduce)');
    expect(indexCss).toContain('animation: none !important');
    expect(indexCss).toContain('html:has(#home) {\n    scroll-behavior: auto;\n  }');
    expect(indexCss).toContain('html:has(#home) {\n  scroll-behavior: smooth;\n}');
  });

  it('supports keyboard navigation across product preview tabs', async () => {
    renderLanding();
    await waitFor(() => {
      expect(screen.getByRole('tab', { name: 'Dashboard' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });

    const dashboardTab = screen.getByRole('tab', { name: 'Dashboard' });
    dashboardTab.focus();
    fireEvent.keyDown(dashboardTab, { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: 'Tasks' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Tasks' })).toHaveFocus();

    fireEvent.keyDown(screen.getByRole('tab', { name: 'Tasks' }), { key: 'End' });
    expect(screen.getByRole('tab', { name: 'Notifications' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('tab', { name: 'Notifications' })).toHaveFocus();
  });

  it('provides accurate SEO metadata and brand favicon usage', () => {
    expect(indexHtml).toContain('<title>Tomorrow — Plan Today. Be Ready for Tomorrow.</title>');
    expect(indexHtml).toContain(
      'Tomorrow is your personal productivity workspace. Plan tasks, organize knowledge, build habits, stay focused, track learning progress, and reflect on your growth — all in one place.',
    );
    expect(indexHtml).toContain('property="og:title"');
    expect(indexHtml).toContain('property="og:description"');
    expect(indexHtml).toContain('property="og:image" content="/logo-icon.png"');
    expect(indexHtml).toContain('name="twitter:card" content="summary"');
    expect(indexHtml).toContain('rel="icon" type="image/png" href="/logo-icon.png"');
  });
});
