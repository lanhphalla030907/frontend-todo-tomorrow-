export const APP_TIMEZONE = 'Asia/Phnom_Penh';

export function getLocale(language = 'en') {
  const base = String(language).toLowerCase().split('-')[0];
  return base === 'km' ? 'km-KH' : 'en-US';
}

export function formatNumber(value, language = 'en') {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return String(value ?? '');
  return new Intl.NumberFormat(getLocale(language)).format(numericValue);
}

export function formatDateTime(value, language = 'en', options = {}) {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat(getLocale(language), {
    timeZone: APP_TIMEZONE,
    dateStyle: 'medium',
    timeStyle: 'short',
    ...options,
  }).format(date);
}

export function formatDate(value, language = 'en', options = {}) {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat(getLocale(language), {
    timeZone: APP_TIMEZONE,
    dateStyle: 'medium',
    ...options,
  }).format(date);
}

export function formatDateKey(dateKey, language = 'en', options = {}) {
  if (!dateKey || typeof dateKey !== 'string') return '';
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some((part) => !Number.isFinite(part))) {
    return dateKey;
  }
  const [year, month, day] = parts;
  const date = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return new Intl.DateTimeFormat(getLocale(language), {
    timeZone: APP_TIMEZONE,
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    ...options,
  }).format(date);
}

export function formatTime(value, language = 'en', options = {}) {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat(getLocale(language), {
    timeZone: APP_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    ...options,
  }).format(date);
}

export function formatMonthYear(year, month, language = 'en') {
  const date = new Date(Date.UTC(year, month - 1, 15, 12, 0, 0));
  return new Intl.DateTimeFormat(getLocale(language), {
    timeZone: APP_TIMEZONE,
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatMonthKey(monthKey, language = 'en') {
  if (!monthKey || typeof monthKey !== 'string') return '';
  const [year, month] = monthKey.split('-').map(Number);
  if (!Number.isFinite(year) || !Number.isFinite(month)) return monthKey;
  return formatMonthYear(year, month, language);
}
