export const MIN_DURATION_SECONDS = 60;
export const MAX_DURATION_SECONDS = 14400;
export const MIN_DURATION_MINUTES = 1;
export const MAX_DURATION_MINUTES = 240;

export const DEFAULT_TIMER_PREFS = {
  pomodoroMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  customMinutes: 45,
};

const TIMER_PREFS_STORAGE_KEY = 'tomorrow.focus.timerPrefs.v1';

export const SESSION_TYPE_THEMES = {
  FOCUS: {
    ring: 'bg-[#6366F1]',
    softBg: 'bg-[#EEF2FF]/60 border-indigo-200',
    badge: 'indigo',
    text: 'text-[#4F46E5]',
  },
  SHORT_BREAK: {
    ring: 'bg-emerald-500',
    softBg: 'bg-emerald-50/70 border-emerald-200',
    badge: 'success',
    text: 'text-emerald-700',
  },
  LONG_BREAK: {
    ring: 'bg-amber-500',
    softBg: 'bg-amber-50/70 border-amber-200',
    badge: 'warning',
    text: 'text-amber-700',
  },
};

export const SESSION_STATUS_BADGE_TONES = {
  IN_PROGRESS: 'indigo',
  COMPLETED: 'success',
  INTERRUPTED: 'warning',
};

/**
 * Calculates remaining seconds purely from the persisted server session
 * (`startedAt` + `plannedDurationSeconds`) and current time.
 */
export function calculateRemainingSeconds(session, nowMs = Date.now()) {
  if (!session || !session.startedAt || !session.plannedDurationSeconds) {
    return 0;
  }
  const startedMs = new Date(session.startedAt).getTime();
  if (Number.isNaN(startedMs)) {
    return 0;
  }
  const endMs = startedMs + session.plannedDurationSeconds * 1000;
  const remainingMs = endMs - nowMs;
  return remainingMs <= 0 ? 0 : Math.ceil(remainingMs / 1000);
}

export function calculateProgressPercent(session, remainingSeconds) {
  if (!session || !session.plannedDurationSeconds) return 0;
  const elapsed = Math.max(0, session.plannedDurationSeconds - remainingSeconds);
  return Math.min(
    100,
    Math.max(0, Math.round((elapsed / session.plannedDurationSeconds) * 100)),
  );
}

export function formatCountdown(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function clampDurationMinutes(value, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(MAX_DURATION_MINUTES, Math.max(MIN_DURATION_MINUTES, Math.round(num)));
}

export function loadTimerPrefs() {
  try {
    const raw = window.localStorage.getItem(TIMER_PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_TIMER_PREFS };
    const parsed = JSON.parse(raw);
    return {
      pomodoroMinutes: clampDurationMinutes(
        parsed?.pomodoroMinutes,
        DEFAULT_TIMER_PREFS.pomodoroMinutes,
      ),
      shortBreakMinutes: clampDurationMinutes(
        parsed?.shortBreakMinutes,
        DEFAULT_TIMER_PREFS.shortBreakMinutes,
      ),
      longBreakMinutes: clampDurationMinutes(
        parsed?.longBreakMinutes,
        DEFAULT_TIMER_PREFS.longBreakMinutes,
      ),
      customMinutes: clampDurationMinutes(
        parsed?.customMinutes,
        DEFAULT_TIMER_PREFS.customMinutes,
      ),
    };
  } catch {
    return { ...DEFAULT_TIMER_PREFS };
  }
}

export function saveTimerPrefs(prefs) {
  try {
    window.localStorage.setItem(TIMER_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota/privacy errors.
  }
}
