import { describe, it, expect } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { MobileBottomNav } from '../layouts/MobileBottomNav.jsx';

const ITEMS = [
  { label: 'Overview', to: '/dashboard' },
  { label: 'Tasks', to: '/tasks' },
  { label: 'Calendar', to: '/calendar' },
  { label: 'Notes', to: '/notes' },
  { label: 'Notifications', to: '/notifications' },
];

function renderNav(initialEntry = '/dashboard') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        {ITEMS.map(({ to }) => (
          <Route key={to} path={to} element={<div data-route={to} />} />
        ))}
      </Routes>
      <MobileBottomNav />
    </MemoryRouter>
  );
}

function getNav({ container }) {
  const nav = container.querySelector('nav[aria-label="Bottom navigation"]');
  expect(nav).toBeInTheDocument();
  return nav;
}

describe('MobileBottomNav', () => {
  it('renders all five navigation items pointing at their routes', () => {
    const { container } = renderNav();
    const nav = getNav({ container });
    expect(nav).toHaveClass('md:hidden');

    const links = Array.from(nav.querySelectorAll('a'));
    expect(links).toHaveLength(ITEMS.length);

    for (const { label, to } of ITEMS) {
      expect(
        links.some(
          (a) => a.textContent?.trim() === label && a.getAttribute('href') === to,
        ),
      ).toBe(true);
    }
  });

  it('respects the iOS safe-area inset at the bottom', () => {
    const { container } = renderNav();
    const nav = getNav({ container });
    expect(nav).toHaveStyle({
      paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))',
    });
  });

  it('highlights the initially active route', () => {
    const { container } = renderNav('/tasks');
    const nav = getNav({ container });

    const active = nav.querySelector('a[aria-current="page"]');
    expect(active?.getAttribute('href')).toBe('/tasks');

    const dashboard = nav.querySelector('a[href="/dashboard"]');
    expect(dashboard?.getAttribute('aria-current')).toBeNull();
  });

  it('updates the active highlight when navigating to another route', () => {
    const { container } = renderNav('/dashboard');
    const nav = getNav({ container });

    expect(nav.querySelector('a[aria-current="page"]')?.getAttribute('href')).toBe(
      '/dashboard',
    );

    const tasks = nav.querySelector('a[href="/tasks"]');
    fireEvent.click(tasks);

    expect(tasks).toHaveAttribute('aria-current', 'page');
    expect(
      nav.querySelector('a[href="/dashboard"]')?.getAttribute('aria-current'),
    ).toBeNull();
  });
});
