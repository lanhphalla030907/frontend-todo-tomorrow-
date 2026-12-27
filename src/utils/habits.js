export const HABIT_CATEGORIES = [
  'HEALTH',
  'FITNESS',
  'STUDY',
  'PRODUCTIVITY',
  'MINDFULNESS',
  'FINANCE',
  'PERSONAL',
  'OTHER',
];

export const HABIT_FREQUENCIES = ['DAILY', 'SELECTED_DAYS'];

export const HABIT_CATEGORY_BADGE_TONES = {
  HEALTH: 'success',
  FITNESS: 'warning',
  STUDY: 'indigo',
  PRODUCTIVITY: 'indigo',
  MINDFULNESS: 'neutral',
  FINANCE: 'success',
  PERSONAL: 'neutral',
  OTHER: 'neutral',
};

export const HABIT_COLORS = [
  '#6366F1',
  '#10B981',
  '#F59E0B',
  '#EF4444',
  '#8B5CF6',
  '#06B6D4',
  '#EC4899',
  '#64748B',
];

export const HABIT_ICONS = [
  'check',
  'flame',
  'heart',
  'dumbbell',
  'book',
  'sparkles',
  'wallet',
  'target',
];

export const WEEKDAY_VALUES = [0, 1, 2, 3, 4, 5, 6];
export const TIME_HHMM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Returns today's YYYY-MM-DD in Asia/Phnom_Penh without relying on client TZ. */
export function getPhnomPenhTodayString(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Phnom_Penh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function getDayOfWeekFromDateString(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function isHabitScheduledOnDate(habit, dateStr) {
  if (!habit || !dateStr) return false;
  if (habit.startDate && dateStr < habit.startDate) return false;
  if (habit.frequency === 'DAILY') return true;
  const days = Array.isArray(habit.scheduledDays) ? habit.scheduledDays : [];
  return days.includes(getDayOfWeekFromDateString(dateStr));
}

export function buildCalendarMonthCells(year, monthIndex) {
  const firstDay = new Date(Date.UTC(year, monthIndex, 1));
  const startWeekday = firstDay.getUTCDay(); // 0=Sun
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();

  const cells = [];
  for (let i = 0; i < startWeekday; i += 1) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    const mm = String(monthIndex + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    cells.push({
      day,
      dateStr: `${year}-${mm}-${dd}`,
    });
  }
  return cells;
}

export function formatMonthLabel(year, monthIndex, locale = 'en') {
  const date = new Date(Date.UTC(year, monthIndex, 15));
  return new Intl.DateTimeFormat(locale === 'km' ? 'km-KH' : 'en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}
