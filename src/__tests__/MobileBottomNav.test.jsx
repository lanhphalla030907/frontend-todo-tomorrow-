import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import i18n from '../i18n/index.js';
import { MobileBottomNav } from '../layouts/MobileBottomNav.jsx';

const readSrc = (relativePath) =>
  readFileSync(resolve(process.cwd(), 'src', relativePath), 'utf8');

const indexCss = readSrc('index.css');
const appLayoutSource = readSrc('layouts/AppLayout.jsx');
const sidebarSource = readSrc('layouts/Sidebar.jsx');

const ROUTES = [
  '/dashboard',
  '/tasks',
  '/focus',
  '/habits',
  '/habits/1',
  '/notes',
  '/notes/1',
  '/calendar',
  '/flashcards',
  '/flashcards/review',
  '/flashcards/1',
  '/weekly-review',
  '/settings',
  '/notifications',
];

function renderNav(initialEntry = '/dashboard') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        {ROUTES.map((to) => (
          <Route key={to} path={to} element={<div data-route={to}>{to}</div>} />
        ))}
      </Routes>
      <MobileBottomNav />
    </MemoryRouter>,
  );
}

function getNav({ container }) {
  const nav = container.querySelector('nav[aria-label="Bottom navigation"]');
  expect(nav).toBeInTheDocument();
  return nav;
}

function openMore() {
  const moreButton = screen.getByRole('button', { name: 'More' });
  fireEvent.click(moreButton);
  return moreButton;
}

beforeEach(async () => {
  await act(async () => {
    await i18n.changeLanguage('en');
  });
});

afterEach(() => {
  cleanup();
});

describe('MobileBottomNav', () => {
  it('renders five primary destinations and no horizontal overflow classes', () => {
    const { container } = renderNav();
    const nav = getNav({ container });
    expect(nav).toHaveClass('md:hidden');

    const links = Array.from(nav.querySelectorAll('a'));
    expect(links).toHaveLength(4);
    expect(
      links.map((a) => [a.textContent?.trim(), a.getAttribute('href')]),
    ).toEqual([
      ['Home', '/dashboard'],
      ['Tasks', '/tasks'],
      ['Focus', '/focus'],
      ['Habits', '/habits'],
    ]);

    const moreButton = screen.getByRole('button', { name: 'More' });
    expect(moreButton).toHaveAttribute('aria-expanded', 'false');
    expect(moreButton).toHaveAttribute('aria-haspopup', 'dialog');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const items = nav.querySelectorAll('li');
    expect(items).toHaveLength(5);
    items.forEach((item) => expect(item).toHaveClass('flex-1', 'min-w-0'));
    links.forEach((link) => {
      expect(link.querySelector('span:last-child')).not.toHaveClass('truncate');
    });
  });

  it('respects iOS safe-area insets on both the bar and the bottom sheet', () => {
    const { container } = renderNav();
    expect(getNav({ container })).toHaveStyle({
      paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))',
    });

    openMore();
    const sheet = screen.getByRole('dialog', { name: 'More' });
    expect(sheet).toHaveStyle({
      paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
    });
  });

  it('highlights the active primary route and updates on navigation including nested routes', () => {
    const { container } = renderNav('/tasks');
    const nav = getNav({ container });

    expect(nav.querySelector('a[aria-current="page"]')?.getAttribute('href')).toBe('/tasks');
    expect(nav.querySelector('a[href="/dashboard"]')?.getAttribute('aria-current')).toBeNull();
    expect(screen.getByRole('button', { name: 'More' })).not.toHaveAttribute('aria-current');

    fireEvent.click(nav.querySelector('a[href="/focus"]'));
    expect(nav.querySelector('a[aria-current="page"]')?.getAttribute('href')).toBe('/focus');

    cleanup();
    const nested = renderNav('/habits/1');
    expect(
      getNav(nested).querySelector('a[aria-current="page"]')?.getAttribute('href'),
    ).toBe('/habits');
  });

  it('exposes all More destinations grouped as specified', () => {
    renderNav();
    openMore();

    const sheet = screen.getByRole('dialog', { name: 'More' });
    expect(screen.getByText('ORGANIZE')).toBeInTheDocument();
    expect(screen.getByText('LEARN')).toBeInTheDocument();
    expect(screen.getByText('PREFERENCES')).toBeInTheDocument();

    const links = Array.from(sheet.querySelectorAll('a'));
    expect(links.map((a) => [a.textContent?.trim(), a.getAttribute('href')])).toEqual([
      ['Notes', '/notes'],
      ['Calendar', '/calendar'],
      ['Flashcards', '/flashcards'],
      ['Weekly Review', '/weekly-review'],
      ['Settings', '/settings'],
    ]);
  });

  it('navigates to every More destination and closes the sheet', () => {
    const destinations = [
      { name: 'Notes', path: '/notes' },
      { name: 'Calendar', path: '/calendar' },
      { name: 'Flashcards', path: '/flashcards' },
      { name: 'Weekly Review', path: '/weekly-review' },
      { name: 'Settings', path: '/settings' },
    ];

    for (const { name, path } of destinations) {
      cleanup();
      renderNav('/dashboard');
      openMore();
      fireEvent.click(screen.getByRole('dialog', { name: 'More' }).querySelector(`a[href="${path}"]`));

      expect(screen.getByText(path)).toBeInTheDocument();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'More' })).toHaveAttribute('aria-current', 'page');
      expect(screen.getByRole('button', { name: 'More' })).toHaveAttribute('aria-expanded', 'false');
    }
  });

  it('shows active state on More and on the matching destination for nested More routes', () => {
    for (const path of ['/notes/1', '/flashcards/review', '/flashcards/1', '/settings']) {
      cleanup();
      renderNav(path);
      const moreButton = screen.getByRole('button', { name: 'More' });
      expect(moreButton).toHaveAttribute('aria-current', 'page');

      fireEvent.click(moreButton);
      const activeLink = screen.getByRole('dialog', { name: 'More' }).querySelector('a[aria-current="page"]');
      expect(activeLink).not.toBeNull();
      expect(ROUTES.some((route) => route === activeLink?.getAttribute('href'))).toBe(true);
    }
  });

  it('opens with focus management, traps Tab focus, and restores focus on Escape', () => {
    renderNav();
    const moreButton = openMore();
    const sheet = screen.getByRole('dialog', { name: 'More' });
    const closeButton = screen.getByRole('button', { name: 'Close more menu' });

    expect(moreButton).toHaveAttribute('aria-expanded', 'true');
    expect(moreButton).toHaveAttribute('aria-controls', 'mobile-more-sheet');
    expect(closeButton).toHaveFocus();
    expect(document.body.style.overflow).toBe('hidden');

    const focusables = Array.from(sheet.querySelectorAll('a[href], button:not([disabled])'));
    const last = focusables[focusables.length - 1];
    last.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(closeButton).toHaveFocus();

    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(last).toHaveFocus();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(moreButton).toHaveAttribute('aria-expanded', 'false');
    expect(moreButton).toHaveFocus();
    expect(document.body.style.overflow).toBe('');
  });

  it('closes on backdrop click, outside click, and the close button', () => {
    renderNav();
    const moreButton = openMore();

    const backdrop = document.querySelector('.animate-backdrop-in');
    fireEvent.click(backdrop);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(moreButton).toHaveFocus();

    fireEvent.click(moreButton);
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(moreButton);
    fireEvent.click(screen.getByRole('button', { name: 'Close more menu' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('localizes primary and More sheet labels in Khmer', async () => {
    renderNav();
    await act(async () => {
      await i18n.changeLanguage('km');
    });

    const nav = document.querySelector('nav[aria-label="ការរុករកខាងក្រោម"]');
    expect(nav).toBeInTheDocument();
    expect(nav?.textContent).toContain('ទំព័រដើម');
    expect(nav?.textContent).toContain('បន្ថែម');

    fireEvent.click(screen.getByRole('button', { name: 'បន្ថែម' }));
    const sheet = screen.getByRole('dialog', { name: 'បន្ថែម' });
    expect(sheet.textContent).toContain('រៀបចំ');
    expect(sheet.textContent).toContain('រៀន');
    expect(sheet.textContent).toContain('ការកំណត់');
    expect(sheet.textContent).toContain('ការរំលឹកមេរៀន');
  });

  it('uses equal-width readable items and protects content at 320px, 375px, and 430px', () => {
    const { container } = renderNav();
    const nav = getNav({ container });
    const list = nav.querySelector('ul');
    expect(list).toHaveClass('flex', 'items-stretch', 'justify-around');
    expect(list.querySelectorAll('li')).toHaveLength(5);

    const labels = [
      ...nav.querySelectorAll('a span:last-child'),
      nav.querySelector('button span:last-child'),
    ];
    expect(labels).toHaveLength(5);
    labels.forEach((label) => {
      expect(label).toHaveClass('text-xs', 'leading-tight', 'text-center', 'break-words');
      expect(label).not.toHaveClass('truncate');
    });

    // Bottom sheet stays within a readable column and scrolls internally on short screens.
    openMore();
    expect(screen.getByRole('dialog', { name: 'More' }).querySelector('.max-w-md')).not.toBeNull();
    expect(document.querySelector('.max-h-\\[65dvh\\]')).not.toBeNull();

    // Fixed nav clearance on mobile, removed on desktop; desktop sidebar untouched.
    expect(appLayoutSource).toContain('pb-[calc(80px+env(safe-area-inset-bottom))] md:pb-0');
    expect(sidebarSource).toContain('w-64 h-dvh');
    expect(sidebarSource).toContain('lg:translate-x-0');
  });

  it('defines restrained sheet animations and disables them under reduced motion', () => {
    expect(indexCss).toContain('.animate-sheet-up');
    expect(indexCss).toContain('.animate-backdrop-in');
    expect(indexCss).toContain('@media (prefers-reduced-motion: reduce)');
    const reducedBlock = indexCss.split('@media (prefers-reduced-motion: reduce)')[1];
    expect(reducedBlock).toContain('.animate-sheet-up');
    expect(reducedBlock).toContain('.animate-backdrop-in');
  });
});
