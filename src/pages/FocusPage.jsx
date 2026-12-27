import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  CheckCircle2,
  Coffee,
  PauseCircle,
  Play,
  Settings2,
  Target,
  Timer,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiClient } from '../api/client.js';
import {
  completeFocusSession,
  focusKeys,
  getActiveFocusSession,
  getFocusGoal,
  getFocusStats,
  interruptFocusSession,
  listFocusSessions,
  startFocusSession,
  updateFocusGoal,
} from '../api/focus.js';
import { formatDateTime, formatNumber } from '../utils/formatters.js';
import {
  MAX_DURATION_MINUTES,
  MIN_DURATION_MINUTES,
  SESSION_STATUS_BADGE_TONES,
  SESSION_TYPE_THEMES,
  calculateProgressPercent,
  calculateRemainingSeconds,
  formatCountdown,
  loadTimerPrefs,
  saveTimerPrefs,
} from '../utils/focus.js';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  PageHeader,
} from '../components/ui/index.js';
import { FocusAnalyticsSection } from '../components/focus/FocusAnalyticsSection.jsx';

const HISTORY_LIMIT = 10;

export function FocusPage() {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.resolvedLanguage || i18n.language;
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();

  const [timerPrefs, setTimerPrefs] = useState(() => loadTimerPrefs());
  const [focusMode, setFocusMode] = useState('POMODORO');
  const [selectedTaskId, setSelectedTaskId] = useState(
    () => searchParams.get('taskId') || '',
  );
  const [historyPage, setHistoryPage] = useState(1);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [banner, setBanner] = useState(null);
  const [configError, setConfigError] = useState('');
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState({ targetMinutes: 120, enabled: true });
  const [goalError, setGoalError] = useState('');

  // Prevents duplicate automatic completion requests for the same session ID.
  const autoCompletedSessionRef = useRef(null);
  // Synchronous guard against rapid double-clicks within the same render tick.
  const inFlightActionRef = useRef(false);

  const activeQuery = useQuery({
    queryKey: focusKeys.active(),
    queryFn: getActiveFocusSession,
  });

  const statsQuery = useQuery({
    queryKey: focusKeys.stats({ range: 'daily' }),
    queryFn: () => getFocusStats({ range: 'daily' }),
  });

  const goalQuery = useQuery({
    queryKey: focusKeys.goal(),
    queryFn: getFocusGoal,
  });

  const historyParams = { page: historyPage, limit: HISTORY_LIMIT };
  const historyQuery = useQuery({
    queryKey: focusKeys.sessions(historyParams),
    queryFn: () => listFocusSessions(historyParams),
    placeholderData: (prev) => prev,
  });

  const tasksQuery = useQuery({
    queryKey: ['tasks', 'focus-picker'],
    queryFn: async () => {
      const response = await apiClient.get('/tasks', {
        params: { page: 1, limit: 100, isDone: false },
      });
      return response.data?.data ?? [];
    },
  });

  const activeSession = activeQuery.data ?? null;
  const tasks = tasksQuery.data ?? [];

  // Safely clear preselected taskId if it no longer exists in the user's tasks.
  useEffect(() => {
    if (!selectedTaskId || !tasksQuery.isSuccess) return;
    if (!tasks.some((task) => task.id === selectedTaskId)) {
      setSelectedTaskId('');
    }
  }, [selectedTaskId, tasks, tasksQuery.isSuccess]);
  const sessions = historyQuery.data?.data ?? [];
  const pagination = historyQuery.data?.pagination ?? {
    page: 1,
    limit: HISTORY_LIMIT,
    total: 0,
    totalPages: 0,
  };

  const invalidateFocus = () => {
    queryClient.invalidateQueries({ queryKey: focusKeys.all });
  };

  const startMutation = useMutation({
    mutationFn: startFocusSession,
    onMutate: () => {
      setBanner(null);
      setConfigError('');
    },
    onSuccess: (response) => {
      const created = response?.data ?? null;
      if (created) {
        queryClient.setQueryData(focusKeys.active(), created);
        autoCompletedSessionRef.current = null;
        setNowMs(Date.now());
      }
      invalidateFocus();
    },
    onError: (err) => {
      if (err?.response?.status === 409) {
        setBanner({ type: 'error', key: 'focus.activeConflictError' });
        queryClient.invalidateQueries({ queryKey: focusKeys.active() });
        return;
      }
      setBanner({ type: 'error', key: 'focus.actionError' });
    },
    onSettled: () => {
      inFlightActionRef.current = false;
    },
  });

  const completeMutation = useMutation({
    mutationFn: completeFocusSession,
    onSuccess: () => {
      queryClient.setQueryData(focusKeys.active(), null);
      setBanner({ type: 'success', key: 'focus.completedBanner' });
      invalidateFocus();
    },
    onError: () => {
      setBanner({ type: 'error', key: 'focus.actionError' });
    },
    onSettled: () => {
      inFlightActionRef.current = false;
    },
  });

  const interruptMutation = useMutation({
    mutationFn: interruptFocusSession,
    onSuccess: () => {
      queryClient.setQueryData(focusKeys.active(), null);
      setBanner({ type: 'warning', key: 'focus.interruptedBanner' });
      invalidateFocus();
    },
    onError: () => {
      setBanner({ type: 'error', key: 'focus.actionError' });
    },
    onSettled: () => {
      inFlightActionRef.current = false;
    },
  });

  const goalMutation = useMutation({
    mutationFn: updateFocusGoal,
    onSuccess: () => {
      setEditingGoal(false);
      setGoalError('');
      invalidateFocus();
    },
    onError: () => {
      setGoalError(t('focus.stats.goalSaveError'));
    },
  });

  // Lightweight 1s tick purely to refresh display from persisted server timestamps.
  useEffect(() => {
    if (!activeSession) return undefined;
    setNowMs(Date.now());

    const intervalId = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        setNowMs(Date.now());
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [activeSession]);

  const remainingSeconds = activeSession
    ? calculateRemainingSeconds(activeSession, nowMs)
    : (focusMode === 'CUSTOM'
        ? timerPrefs.customMinutes
        : timerPrefs.pomodoroMinutes) * 60;

  const progressPercent = activeSession
    ? calculateProgressPercent(activeSession, remainingSeconds)
    : 0;

  // Auto-complete exactly once when an active session countdown reaches zero.
  useEffect(() => {
    if (!activeSession) return;
    if (remainingSeconds > 0) return;
    if (completeMutation.isPending) return;
    if (autoCompletedSessionRef.current === activeSession.id) return;

    autoCompletedSessionRef.current = activeSession.id;
    completeMutation.mutate(activeSession.id);
  }, [activeSession, remainingSeconds, completeMutation]);

  const updatePref = (key, rawValue) => {
    const num = Number(rawValue);
    setConfigError('');
    setTimerPrefs((prev) => {
      const next = { ...prev, [key]: Number.isFinite(num) ? num : '' };
      if (
        Number.isInteger(num) &&
        num >= MIN_DURATION_MINUTES &&
        num <= MAX_DURATION_MINUTES
      ) {
        saveTimerPrefs(next);
      }
      return next;
    });
  };

  const handleStart = (type, modeOverride) => {
    if (inFlightActionRef.current || startMutation.isPending || activeSession) return;

    const mode =
      type === 'FOCUS' ? modeOverride || focusMode : 'POMODORO';
    const minutesRaw =
      type === 'SHORT_BREAK'
        ? timerPrefs.shortBreakMinutes
        : type === 'LONG_BREAK'
          ? timerPrefs.longBreakMinutes
          : mode === 'CUSTOM'
            ? timerPrefs.customMinutes
            : timerPrefs.pomodoroMinutes;

    const minutes = Number(minutesRaw);
    if (
      !Number.isInteger(minutes) ||
      minutes < MIN_DURATION_MINUTES ||
      minutes > MAX_DURATION_MINUTES
    ) {
      setConfigError(t('focus.config.invalidDuration'));
      return;
    }

    setConfigError('');
    const payload = {
      type,
      mode,
      plannedDurationSeconds: minutes * 60,
    };
    if (type === 'FOCUS' && selectedTaskId) {
      payload.taskId = selectedTaskId;
    }
    inFlightActionRef.current = true;
    startMutation.mutate(payload);
  };

  const handleComplete = () => {
    if (
      inFlightActionRef.current ||
      !activeSession ||
      completeMutation.isPending ||
      interruptMutation.isPending
    ) {
      return;
    }
    inFlightActionRef.current = true;
    autoCompletedSessionRef.current = activeSession.id;
    completeMutation.mutate(activeSession.id);
  };

  const handleInterrupt = () => {
    if (
      inFlightActionRef.current ||
      !activeSession ||
      completeMutation.isPending ||
      interruptMutation.isPending
    ) {
      return;
    }
    inFlightActionRef.current = true;
    autoCompletedSessionRef.current = activeSession.id;
    interruptMutation.mutate(activeSession.id);
  };

  const handleSaveGoal = (e) => {
    e.preventDefault();
    const target = Number(goalDraft.targetMinutes);
    if (!Number.isInteger(target) || target < 10 || target > 720) {
      setGoalError(t('focus.stats.goalInvalid'));
      return;
    }
    goalMutation.mutate({
      targetMinutes: target,
      enabled: Boolean(goalDraft.enabled),
    });
  };

  const theme =
    SESSION_TYPE_THEMES[activeSession?.type || 'FOCUS'] ||
    SESSION_TYPE_THEMES.FOCUS;

  const stats = statsQuery.data ?? {
    todayFocusMinutes: 0,
    completedFocusSessions: 0,
    dailyGoal: {
      targetMinutes: goalQuery.data?.targetMinutes ?? 120,
      enabled: goalQuery.data?.enabled ?? true,
      completedMinutes: 0,
      progressPercentage: 0,
    },
  };

  const goalInfo = stats.dailyGoal ?? {
    targetMinutes: 120,
    enabled: true,
    completedMinutes: 0,
    progressPercentage: 0,
  };

  const isBusy =
    startMutation.isPending ||
    completeMutation.isPending ||
    interruptMutation.isPending;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('focus.title')}
        description={t('focus.description')}
      />

      {(activeQuery.isError || statsQuery.isError || goalQuery.isError) && (
        <Card className="border-rose-200 bg-rose-50/50">
          <CardContent className="py-3.5 text-sm text-rose-700 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{t('focus.loadError')}</span>
          </CardContent>
        </Card>
      )}

      {banner && (
        <div
          role={banner.type === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={`rounded-xl border px-4 py-3 text-sm flex items-center gap-2 ${
            banner.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-700'
              : banner.type === 'warning'
                ? 'border-amber-200 bg-amber-50 text-amber-800'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {banner.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{t(banner.key)}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main timer card */}
        <Card className={`lg:col-span-2 border ${activeSession ? theme.softBg : 'border-slate-200/90'}`}>
          <CardContent className="p-6 sm:p-8 flex flex-col items-center text-center space-y-6">
            <div className="flex flex-wrap items-center justify-center gap-2">
              {activeSession ? (
                <>
                  <Badge tone={theme.badge}>
                    {t(`focus.types.${activeSession.type}`)}
                  </Badge>
                  <Badge tone="neutral">
                    {t(`focus.modes.${activeSession.mode}`)}
                  </Badge>
                </>
              ) : (
                <Badge tone="neutral">{t('focus.timer.readyLabel')}</Badge>
              )}
            </div>

            <div
              className={`text-6xl sm:text-7xl font-semibold tracking-tight tabular-nums ${
                activeSession ? theme.text : 'text-[#0F172A]'
              }`}
              aria-live="polite"
              data-testid="focus-countdown"
            >
              {formatCountdown(remainingSeconds)}
            </div>

            <div className="w-full max-w-md space-y-2">
              <div className="h-2.5 w-full rounded-full bg-slate-200/70 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${theme.ring}`}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  {t('focus.timer.plannedDuration', {
                    minutes: Math.round(
                      (activeSession
                        ? activeSession.plannedDurationSeconds
                        : (focusMode === 'CUSTOM'
                            ? timerPrefs.customMinutes
                            : timerPrefs.pomodoroMinutes) * 60) / 60,
                    ),
                  })}
                </span>
                <span className="truncate max-w-[260px]">
                  {activeSession?.task?.title
                    ? t('focus.timer.linkedTask', {
                        title: activeSession.task.title,
                      })
                    : t('focus.timer.noLinkedTask')}
                </span>
              </div>
            </div>

            {activeSession ? (
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Button
                  type="button"
                  onClick={handleComplete}
                  disabled={isBusy}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {completeMutation.isPending
                    ? t('focus.controls.completing')
                    : t('focus.controls.completeSession')}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleInterrupt}
                  disabled={isBusy}
                >
                  <PauseCircle className="h-4 w-4" />
                  {interruptMutation.isPending
                    ? t('focus.controls.interrupting')
                    : t('focus.controls.interruptSession')}
                </Button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                <Button
                  type="button"
                  onClick={() => handleStart('FOCUS')}
                  disabled={isBusy || activeQuery.isLoading}
                >
                  <Play className="h-4 w-4" />
                  {startMutation.isPending
                    ? t('focus.controls.starting')
                    : t('focus.controls.startFocus')}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => handleStart('SHORT_BREAK', 'POMODORO')}
                  disabled={isBusy || activeQuery.isLoading}
                >
                  <Coffee className="h-4 w-4" />
                  {t('focus.controls.startShortBreak')}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => handleStart('LONG_BREAK', 'POMODORO')}
                  disabled={isBusy || activeQuery.isLoading}
                >
                  <Coffee className="h-4 w-4" />
                  {t('focus.controls.startLongBreak')}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right column: Today stats & goal */}
        <div className="space-y-6">
          <Card>
            <CardContent className="p-5 grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-slate-500">
                  {t('focus.stats.todayMinutes')}
                </p>
                <p className="mt-1 text-2xl font-semibold text-[#0F172A]">
                  {t('focus.stats.minutesValue', {
                    count: stats.todayFocusMinutes,
                  })}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">
                  {t('focus.stats.completedToday')}
                </p>
                <p className="mt-1 text-2xl font-semibold text-[#0F172A]">
                  {formatNumber(stats.completedFocusSessions, currentLang)}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-[#6366F1]" />
                <h2 className="text-sm font-semibold text-[#0F172A]">
                  {t('focus.stats.goalTitle')}
                </h2>
              </div>
              {!editingGoal && (
                <button
                  type="button"
                  onClick={() => {
                    setGoalDraft({
                      targetMinutes: goalInfo.targetMinutes,
                      enabled: goalInfo.enabled,
                    });
                    setGoalError('');
                    setEditingGoal(true);
                  }}
                  className="text-xs font-medium text-[#6366F1] hover:text-[#4F46E5] cursor-pointer"
                >
                  {t('focus.stats.editGoal')}
                </button>
              )}
            </CardHeader>
            <CardContent className="space-y-3">
              {editingGoal ? (
                <form onSubmit={handleSaveGoal} className="space-y-3">
                  <div className="space-y-1">
                    <label
                      htmlFor="focus-goal-target"
                      className="block text-xs font-medium text-slate-600"
                    >
                      {t('focus.stats.targetMinutesLabel')}
                    </label>
                    <input
                      id="focus-goal-target"
                      type="number"
                      min={10}
                      max={720}
                      value={goalDraft.targetMinutes}
                      onChange={(e) =>
                        setGoalDraft((prev) => ({
                          ...prev,
                          targetMinutes: e.target.value,
                        }))
                      }
                      className="block w-full h-9 rounded-lg border border-slate-200 px-3 text-sm"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={goalDraft.enabled}
                      onChange={(e) =>
                        setGoalDraft((prev) => ({
                          ...prev,
                          enabled: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-[#6366F1]"
                    />
                    {t('focus.stats.goalEnabledLabel')}
                  </label>
                  {goalError && (
                    <p className="text-xs text-rose-600">{goalError}</p>
                  )}
                  <div className="flex items-center gap-2 justify-end">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setEditingGoal(false)}
                    >
                      {t('common.cancel')}
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={goalMutation.isPending}
                    >
                      {t('focus.stats.saveGoal')}
                    </Button>
                  </div>
                </form>
              ) : goalInfo.enabled ? (
                <>
                  <div className="flex items-center justify-between text-xs text-slate-600">
                    <span>
                      {t('focus.stats.goalProgress', {
                        completed: formatNumber(
                          goalInfo.completedMinutes,
                          currentLang,
                        ),
                        target: formatNumber(goalInfo.targetMinutes, currentLang),
                      })}
                    </span>
                    <span className="font-semibold text-[#0F172A]">
                      {formatNumber(goalInfo.progressPercentage, currentLang)}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        goalInfo.goalAchieved ? 'bg-emerald-500' : 'bg-[#6366F1]'
                      }`}
                      style={{
                        width: `${Math.min(100, Math.max(0, goalInfo.progressPercentage))}%`,
                      }}
                    />
                  </div>
                  <p className="text-xs text-slate-500">
                    {goalInfo.goalAchieved
                      ? t('focus.stats.goalAchieved')
                      : t('focus.stats.goalRemaining', {
                          count: Math.max(
                            0,
                            goalInfo.targetMinutes - goalInfo.completedMinutes,
                          ),
                        })}
                  </p>
                </>
              ) : (
                <p className="text-xs text-slate-500">
                  {t('focus.stats.goalDisabled')}
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Session configuration */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Settings2 className="h-4 w-4 text-[#6366F1]" />
            <h2 className="text-sm font-semibold text-[#0F172A]">
              {t('focus.config.title')}
            </h2>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {configError && (
            <p role="alert" className="text-xs text-rose-600">
              {configError}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-600">
                {t('focus.config.modeLabel')}
              </span>
              <div className="grid grid-cols-2 rounded-xl border border-slate-200 bg-slate-50 p-0.5">
                {['POMODORO', 'CUSTOM'].map((m) => (
                  <button
                    key={m}
                    type="button"
                    disabled={Boolean(activeSession)}
                    onClick={() => setFocusMode(m)}
                    className={`rounded-lg py-1.5 text-xs font-medium cursor-pointer disabled:cursor-not-allowed ${
                      focusMode === m
                        ? 'bg-white text-[#0F172A] shadow-xs'
                        : 'text-slate-500'
                    }`}
                  >
                    {t(`focus.modes.${m}`)}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="focus-pomodoro-min"
                className="block text-xs font-medium text-slate-600"
              >
                {t('focus.config.pomodoroLabel')}
              </label>
              <input
                id="focus-pomodoro-min"
                type="number"
                min={MIN_DURATION_MINUTES}
                max={MAX_DURATION_MINUTES}
                disabled={Boolean(activeSession)}
                value={timerPrefs.pomodoroMinutes}
                onChange={(e) => updatePref('pomodoroMinutes', e.target.value)}
                className="block w-full h-9 rounded-xl border border-slate-200 bg-white px-3 text-sm disabled:bg-slate-50"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="focus-short-break-min"
                className="block text-xs font-medium text-slate-600"
              >
                {t('focus.config.shortBreakLabel')}
              </label>
              <input
                id="focus-short-break-min"
                type="number"
                min={MIN_DURATION_MINUTES}
                max={MAX_DURATION_MINUTES}
                disabled={Boolean(activeSession)}
                value={timerPrefs.shortBreakMinutes}
                onChange={(e) => updatePref('shortBreakMinutes', e.target.value)}
                className="block w-full h-9 rounded-xl border border-slate-200 bg-white px-3 text-sm disabled:bg-slate-50"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="focus-long-break-min"
                className="block text-xs font-medium text-slate-600"
              >
                {t('focus.config.longBreakLabel')}
              </label>
              <input
                id="focus-long-break-min"
                type="number"
                min={MIN_DURATION_MINUTES}
                max={MAX_DURATION_MINUTES}
                disabled={Boolean(activeSession)}
                value={timerPrefs.longBreakMinutes}
                onChange={(e) => updatePref('longBreakMinutes', e.target.value)}
                className="block w-full h-9 rounded-xl border border-slate-200 bg-white px-3 text-sm disabled:bg-slate-50"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="focus-custom-min"
                className="block text-xs font-medium text-slate-600"
              >
                {t('focus.config.customLabel')}
              </label>
              <input
                id="focus-custom-min"
                type="number"
                min={MIN_DURATION_MINUTES}
                max={MAX_DURATION_MINUTES}
                disabled={Boolean(activeSession)}
                value={timerPrefs.customMinutes}
                onChange={(e) => updatePref('customMinutes', e.target.value)}
                className="block w-full h-9 rounded-xl border border-slate-200 bg-white px-3 text-sm disabled:bg-slate-50"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div className="space-y-1.5">
              <label
                htmlFor="focus-task-select"
                className="block text-xs font-medium text-slate-600"
              >
                {t('focus.config.taskLabel')}
              </label>
              <select
                id="focus-task-select"
                value={selectedTaskId}
                disabled={Boolean(activeSession)}
                onChange={(e) => setSelectedTaskId(e.target.value)}
                className="block w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-[#0F172A] disabled:bg-slate-50"
              >
                <option value="">{t('focus.config.noTaskOption')}</option>
                {tasks.map((task) => (
                  <option key={task.id} value={task.id}>
                    {task.title}
                  </option>
                ))}
              </select>
            </div>
            <p className="text-xs text-slate-500">
              {t('focus.config.durationHint')}
            </p>
          </div>
        </CardContent>
      </Card>

      <FocusAnalyticsSection />

      {/* Session history */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Timer className="h-4 w-4 text-[#6366F1]" />
            <h2 className="text-sm font-semibold text-[#0F172A]">
              {t('focus.history.title')}
            </h2>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {historyQuery.isLoading ? (
            <div className="space-y-2.5">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-12 rounded-xl bg-slate-100 animate-pulse"
                />
              ))}
            </div>
          ) : historyQuery.isError ? (
            <p className="text-sm text-rose-600">{t('focus.history.error')}</p>
          ) : sessions.length === 0 ? (
            <EmptyState
              icon={Timer}
              title={t('focus.history.emptyTitle')}
              description={t('focus.history.emptyDescription')}
            />
          ) : (
            <>
              <ul className="divide-y divide-slate-100 -mx-5 sm:-mx-6">
                {sessions.map((s) => (
                  <li
                    key={s.id}
                    className="px-5 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <Badge tone={SESSION_TYPE_THEMES[s.type]?.badge || 'neutral'}>
                        {t(`focus.types.${s.type}`)}
                      </Badge>
                      <Badge tone={SESSION_STATUS_BADGE_TONES[s.status] || 'neutral'}>
                        {t(`focus.statuses.${s.status}`)}
                      </Badge>
                      {s.task?.title && (
                        <span className="text-xs font-medium text-[#0F172A] truncate max-w-[220px]">
                          {s.task.title}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 shrink-0">
                      <span>
                        {t('focus.history.planned')}:{' '}
                        {Math.round(s.plannedDurationSeconds / 60)}m
                      </span>
                      <span>
                        {t('focus.history.actual')}:{' '}
                        {s.actualDurationSeconds !== null &&
                        s.actualDurationSeconds !== undefined
                          ? `${Math.round(s.actualDurationSeconds / 60)}m`
                          : t('focus.history.notFinished')}
                      </span>
                      <span className="text-slate-400">
                        {formatDateTime(s.startedAt, currentLang)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>

              {pagination.totalPages > 1 && (
                <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                    disabled={pagination.page <= 1}
                  >
                    {t('focus.history.previousPage')}
                  </Button>
                  <span className="text-xs text-slate-500">
                    {t('focus.history.pageIndicator', {
                      page: formatNumber(pagination.page, currentLang),
                      totalPages: formatNumber(pagination.totalPages, currentLang),
                    })}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setHistoryPage((p) =>
                        Math.min(pagination.totalPages, p + 1),
                      )
                    }
                    disabled={pagination.page >= pagination.totalPages}
                  >
                    {t('focus.history.nextPage')}
                  </Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
