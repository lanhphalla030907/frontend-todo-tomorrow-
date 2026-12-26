import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import i18n, { LANGUAGE_STORAGE_KEY } from '../i18n/index.js';
import enTranslation from '../i18n/locales/en/translation.json';
import kmTranslation from '../i18n/locales/km/translation.json';
import { LanguageSwitcher } from '../components/LanguageSwitcher.jsx';
import { Sidebar } from '../layouts/Sidebar.jsx';
import { MobileBottomNav } from '../layouts/MobileBottomNav.jsx';
import { formatDate, formatDateTime, formatMonthYear, formatNumber } from '../utils/formatters.js';

function collectKeys(obj, prefix = '') {
  const keys = [];
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      keys.push(...collectKeys(value, fullKey));
    } else {
      keys.push(fullKey);
    }
  }
  return keys.sort();
}

describe('i18n configuration and translation parity', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await act(async () => {
      await i18n.changeLanguage('en');
    });
  });

  it('has complete key parity between English and Khmer translations', () => {
    const enKeys = collectKeys(enTranslation);
    const kmKeys = collectKeys(kmTranslation);

    const missingInKm = enKeys.filter((key) => !kmKeys.includes(key));
    const extraInKm = kmKeys.filter((key) => !enKeys.includes(key));

    expect(missingInKm).toEqual([]);
    expect(extraInKm).toEqual([]);
  });

  it('keeps weekday arrays of length 7 in both languages', () => {
    expect(enTranslation.calendar.weekdays).toHaveLength(7);
    expect(kmTranslation.calendar.weekdays).toHaveLength(7);
  });

  it('defaults to English and sets document lang', () => {
    expect(i18n.language).toBe('en');
    expect(document.documentElement.lang).toBe('en');
  });

  it('switches immediately between English and Khmer via compact LanguageSwitcher and persists in localStorage', async () => {
    render(
      <MemoryRouter>
        <LanguageSwitcher variant="compact" />
        <Sidebar isOpen={false} onClose={() => {}} />
        <MobileBottomNav />
      </MemoryRouter>,
    );

    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Overview')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /change language/i }));
    await act(async () => {
      fireEvent.click(screen.getByRole('option', { name: /ភាសាខ្មែរ/i }));
    });

    expect(i18n.language).toBe('km');
    expect(document.documentElement.lang).toBe('km');
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('km');
    expect(screen.getByText('ផ្ទាំងគ្រប់គ្រង')).toBeInTheDocument();
    expect(screen.getByText('ទិដ្ឋភាពទូទៅ')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /ប្តូរភាសា/i }));
    await act(async () => {
      fireEvent.click(screen.getByRole('option', { name: /english/i }));
    });

    expect(i18n.language).toBe('en');
    expect(document.documentElement.lang).toBe('en');
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en');
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });

  it('switches language via segmented LanguageSwitcher (Settings page variant)', async () => {
    render(<LanguageSwitcher variant="segmented" />);

    const khmerBtn = screen.getByRole('button', { name: /ភាសាខ្មែរ/i });
    const englishBtn = screen.getByRole('button', { name: /english/i });

    expect(englishBtn).toHaveAttribute('aria-pressed', 'true');
    expect(khmerBtn).toHaveAttribute('aria-pressed', 'false');

    await act(async () => {
      fireEvent.click(khmerBtn);
    });

    expect(khmerBtn).toHaveAttribute('aria-pressed', 'true');
    expect(englishBtn).toHaveAttribute('aria-pressed', 'false');
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('km');
  });

  it('formats dates, times, months, and numbers in both locales with Asia/Phnom_Penh timezone', () => {
    const sample = '2026-12-25T08:00:00.000Z'; // 15:00 in Asia/Phnom_Penh

    const enDateTime = formatDateTime(sample, 'en');
    const kmDateTime = formatDateTime(sample, 'km');
    expect(enDateTime).toContain('2026');
    expect(kmDateTime).toBeTruthy();

    expect(formatDate(sample, 'en')).toContain('2026');
    expect(formatDate(sample, 'km')).toBeTruthy();

    expect(formatMonthYear(2026, 12, 'en')).toContain('December');
    expect(formatMonthYear(2026, 12, 'km')).toBeTruthy();

    expect(formatNumber(42, 'en')).toBe('42');
    expect(formatNumber(42, 'km')).toBeTruthy();
  });
});
