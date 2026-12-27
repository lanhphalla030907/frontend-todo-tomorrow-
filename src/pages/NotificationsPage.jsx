import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Layers,
  Link2,
  Loader2,
  Timer,
  Unlink,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiClient } from '../api/client.js';
import { formatDateTime } from '../utils/formatters.js';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  Input,
  PageHeader,
} from '../components/ui/index.js';

const TELEGRAM_BOT_USERNAME =
  import.meta.env.VITE_TELEGRAM_BOT_USERNAME || 'tommorow93_bot';
const POLL_INTERVAL_MS = 3000;

function getExpiryState(expiresAt) {
  if (!expiresAt) return { expired: true, msLeft: 0 };
  const msLeft = new Date(expiresAt).getTime() - Date.now();
  return { expired: msLeft <= 0, msLeft: Math.max(0, msLeft) };
}

function formatTimeLeft(msLeft) {
  const totalSeconds = Math.max(0, Math.ceil(msLeft / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function NotificationsPage() {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.resolvedLanguage || i18n.language;
  const queryClient = useQueryClient();
  const [linkResult, setLinkResult] = useState(null);
  const [linkErrorKey, setLinkErrorKey] = useState('');
  const [copyStatus, setCopyStatus] = useState('idle');
  const [justConnected, setJustConnected] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const [dailyEnabledDraft, setDailyEnabledDraft] = useState(null);
  const [dailyTimeDraft, setDailyTimeDraft] = useState(null);
  const [dailyFeedback, setDailyFeedback] = useState(null);
  const [flashcardEnabledDraft, setFlashcardEnabledDraft] = useState(null);
  const [flashcardTimeDraft, setFlashcardTimeDraft] = useState(null);
  const [flashcardFeedback, setFlashcardFeedback] = useState(null);
  const [now, setNow] = useState(Date.now());
  const expiryTimeoutRef = useRef(null);
  const copyResetRef = useRef(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['notification-settings'],
    queryFn: async () => {
      const response = await apiClient.get('/notification-settings');
      return response.data?.data;
    },
    refetchInterval: (query) => {
      const settings = query.state.data;
      const hasActiveToken = Boolean(linkResult?.token);
      const expired = linkResult?.expiresAt
        ? getExpiryState(linkResult.expiresAt).expired
        : true;
      if (hasActiveToken && !expired && !settings?.telegramLinked) {
        return POLL_INTERVAL_MS;
      }
      return false;
    },
  });

  const isLinked = Boolean(data?.telegramLinked);
  const activeToken = linkResult?.token ?? null;
  const expiresAt = linkResult?.expiresAt ?? null;
  const expiry = getExpiryState(expiresAt);
  const hasActiveLinkFlow = Boolean(activeToken) && !expiry.expired && !isLinked;
  const isExpired = Boolean(activeToken) && expiry.expired && !isLinked;

  const clearExpiryTimeout = () => {
    if (expiryTimeoutRef.current) {
      clearTimeout(expiryTimeoutRef.current);
      expiryTimeoutRef.current = null;
    }
  };

  const clearCopyResetTimeout = () => {
    if (copyResetRef.current) {
      clearTimeout(copyResetRef.current);
      copyResetRef.current = null;
    }
  };

  const clearLinkFlow = ({ keepSuccess = false } = {}) => {
    clearExpiryTimeout();
    setLinkResult(null);
    setLinkErrorKey('');
    setCopyStatus('idle');
    if (!keepSuccess) {
      setJustConnected(false);
    }
  };

  // Tick while there is an active token so countdown/expiry updates.
  useEffect(() => {
    if (!activeToken || !expiresAt || isLinked) return undefined;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [activeToken, expiresAt, isLinked]);

  // Schedule expiry handling for the active token.
  useEffect(() => {
    clearExpiryTimeout();
    if (!activeToken || !expiresAt || isLinked) return undefined;

    const msLeft = new Date(expiresAt).getTime() - Date.now();
    if (msLeft <= 0) {
      setNow(Date.now());
      return undefined;
    }

    expiryTimeoutRef.current = window.setTimeout(() => {
      setNow(Date.now());
      setCopyStatus('idle');
      setLinkErrorKey('notifications.telegram.expiredError');
      // Clear token from state on expiry (security requirement).
      setLinkResult(null);
    }, msLeft);

    return () => {
      clearExpiryTimeout();
    };
  }, [activeToken, expiresAt, isLinked]);

  // When linked becomes true during an active flow, stop polling and clear token.
  useEffect(() => {
    if (!isLinked || !activeToken) return;
    clearExpiryTimeout();
    setLinkResult(null);
    setLinkErrorKey('');
    setCopyStatus('idle');
    setJustConnected(true);
    queryClient.invalidateQueries({ queryKey: ['notification-settings'] });
  }, [isLinked, activeToken, queryClient]);

  // Cleanup on unmount.
  useEffect(() => {
    return () => {
      clearExpiryTimeout();
      clearCopyResetTimeout();
    };
  }, []);

  const updateMutation = useMutation({
    mutationFn: async (payload) => apiClient.patch('/notification-settings', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notification-settings'] });
    },
  });

  const savedDailyEnabled =
    data?.dailyReminderEnabled !== undefined
      ? Boolean(data.dailyReminderEnabled)
      : true;
  const savedDailyTime = data?.dailyReminderTime || '20:00';
  const dailyEnabled =
    dailyEnabledDraft !== null ? dailyEnabledDraft : savedDailyEnabled;
  const dailyTime = dailyTimeDraft !== null ? dailyTimeDraft : savedDailyTime;
  const isDailyTimeValid = /^([01]\d|2[0-3]):[0-5]\d$/.test(dailyTime);
  const hasDailyChanges =
    Boolean(data) &&
    (dailyEnabled !== savedDailyEnabled || dailyTime !== savedDailyTime);

  const dailySaveMutation = useMutation({
    mutationFn: async (payload) =>
      apiClient.patch('/notification-settings', payload),
    onMutate: () => {
      setDailyFeedback(null);
    },
    onSuccess: (response) => {
      const updated = response?.data?.data;
      if (updated) {
        queryClient.setQueryData(['notification-settings'], updated);
      }
      setDailyEnabledDraft(null);
      setDailyTimeDraft(null);
      setDailyFeedback({
        type: 'success',
        messageKey: 'notifications.dailyReminder.saveSuccess',
      });
      queryClient.invalidateQueries({ queryKey: ['notification-settings'] });
    },
    onError: () => {
      setDailyFeedback({
        type: 'error',
        messageKey: 'notifications.dailyReminder.saveError',
      });
    },
  });

  const handleSaveDailyReminder = () => {
    if (
      !hasDailyChanges ||
      !isDailyTimeValid ||
      dailySaveMutation.isPending ||
      isLoading
    ) {
      return;
    }
    dailySaveMutation.mutate({
      dailyReminderEnabled: dailyEnabled,
      dailyReminderTime: dailyTime,
    });
  };

  const savedFlashcardEnabled =
    data?.flashcardReminderEnabled !== undefined
      ? Boolean(data.flashcardReminderEnabled)
      : true;
  const savedFlashcardTime = data?.flashcardReminderTime || '09:00';
  const flashcardEnabled =
    flashcardEnabledDraft !== null
      ? flashcardEnabledDraft
      : savedFlashcardEnabled;
  const flashcardTime =
    flashcardTimeDraft !== null ? flashcardTimeDraft : savedFlashcardTime;
  const isFlashcardTimeValid = /^([01]\d|2[0-3]):[0-5]\d$/.test(flashcardTime);
  const hasFlashcardChanges =
    Boolean(data) &&
    (flashcardEnabled !== savedFlashcardEnabled ||
      flashcardTime !== savedFlashcardTime);

  const flashcardSaveMutation = useMutation({
    mutationFn: async (payload) =>
      apiClient.patch('/notification-settings', payload),
    onMutate: () => {
      setFlashcardFeedback(null);
    },
    onSuccess: (response) => {
      const updated = response?.data?.data;
      if (updated) {
        queryClient.setQueryData(['notification-settings'], updated);
      }
      setFlashcardEnabledDraft(null);
      setFlashcardTimeDraft(null);
      setFlashcardFeedback({
        type: 'success',
        messageKey: 'flashcards.reminderSettings.saveSuccess',
      });
      queryClient.invalidateQueries({ queryKey: ['notification-settings'] });
    },
    onError: () => {
      setFlashcardFeedback({
        type: 'error',
        messageKey: 'flashcards.reminderSettings.saveError',
      });
    },
  });

  const handleSaveFlashcardReminder = () => {
    if (
      !hasFlashcardChanges ||
      !isFlashcardTimeValid ||
      flashcardSaveMutation.isPending ||
      isLoading
    ) {
      return;
    }
    flashcardSaveMutation.mutate({
      flashcardReminderEnabled: flashcardEnabled,
      flashcardReminderTime: flashcardTime,
    });
  };

  const linkMutation = useMutation({
    mutationFn: async () => {
      const response = await apiClient.post('/notification-settings/telegram/link');
      return response.data?.data ?? null;
    },
    onMutate: () => {
      setLinkErrorKey('');
      setCopyStatus('idle');
      setJustConnected(false);
      clearExpiryTimeout();
    },
    onSuccess: (result) => {
      if (!result?.token || !result?.expiresAt) {
        setLinkErrorKey('notifications.telegram.invalidTokenError');
        setLinkResult(null);
        return;
      }
      // Never reuse an old token: always replace with the freshly generated one.
      setLinkResult({ token: result.token, expiresAt: result.expiresAt });
      setNow(Date.now());
      // Kick off an immediate check so the UI updates quickly after linking.
      refetch();
    },
    onError: () => {
      setLinkErrorKey('notifications.telegram.generateError');
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: async () => apiClient.delete('/notification-settings/telegram'),
    onSuccess: () => {
      clearLinkFlow();
      setConfirmDisconnect(false);
      setJustConnected(false);
      queryClient.invalidateQueries({ queryKey: ['notification-settings'] });
    },
    onError: () => {
      setLinkErrorKey('notifications.telegram.disconnectError');
    },
  });

  const telegramDeepLink =
    activeToken && !expiry.expired && TELEGRAM_BOT_USERNAME
      ? `https://t.me/${TELEGRAM_BOT_USERNAME}?start=${encodeURIComponent(activeToken)}`
      : null;

  const handleCopyToken = async () => {
    if (!activeToken || expiry.expired) return;
    try {
      await navigator.clipboard.writeText(activeToken);
      setCopyStatus('copied');
      clearCopyResetTimeout();
      copyResetRef.current = window.setTimeout(() => setCopyStatus('idle'), 2000);
    } catch {
      setCopyStatus('error');
      clearCopyResetTimeout();
      copyResetRef.current = window.setTimeout(() => setCopyStatus('idle'), 2500);
    }
  };

  const handleDisconnect = () => {
    setConfirmDisconnect(true);
  };

  const handleConfirmDisconnect = () => {
    disconnectMutation.mutate();
  };

  const handleCancelDisconnect = () => {
    if (!disconnectMutation.isPending) {
      setConfirmDisconnect(false);
    }
  };

  const handleCancelLinkFlow = () => {
    clearLinkFlow();
  };

  // Use `now` so the countdown rerenders every second while active.
  const timeLeftLabel =
    activeToken && !expiry.expired ? formatTimeLeft(new Date(expiresAt).getTime() - now) : null;

  return (
    <div className="max-w-3xl">
      <PageHeader
        title={t('notifications.title')}
        description={t('notifications.description')}
      />

      {isError && (
        <Card className="mb-6 border-rose-200 bg-rose-50/50">
          <CardContent className="py-3.5 text-sm text-rose-700 flex items-start gap-2">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{t('notifications.loadError')}</span>
          </CardContent>
        </Card>
      )}

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <Bell className="h-4 w-4 text-[#6366F1] shrink-0" />
              <h2 className="text-sm font-semibold text-[#0F172A]">
                {t('notifications.preferences.title')}
              </h2>
            </div>
            {isLoading && <Badge>{t('common.loading')}</Badge>}
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#0F172A]">
                  {t('notifications.preferences.telegramTitle')}
                </p>
                <p className="text-xs text-slate-500">
                  {t('notifications.preferences.telegramDescription')}
                </p>
              </div>
              <input
                type="checkbox"
                className="h-4 w-4 accent-[#6366F1] cursor-pointer shrink-0"
                checked={Boolean(data?.telegramEnabled)}
                onChange={(e) =>
                  updateMutation.mutate({ telegramEnabled: e.target.checked })
                }
                disabled={updateMutation.isPending || isLoading}
                aria-label={t('notifications.preferences.telegramAriaLabel')}
              />
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-5">
              <div>
                <p className="text-sm font-medium text-[#0F172A]">
                  {t('notifications.preferences.pushTitle')}
                </p>
                <p className="text-xs text-slate-500">
                  {t('notifications.preferences.pushDescription')}
                </p>
              </div>
              <input
                type="checkbox"
                className="h-4 w-4 accent-[#6366F1] cursor-pointer shrink-0"
                checked={Boolean(data?.pushEnabled)}
                onChange={(e) =>
                  updateMutation.mutate({ pushEnabled: e.target.checked })
                }
                disabled={updateMutation.isPending || isLoading}
                aria-label={t('notifications.preferences.pushAriaLabel')}
              />
            </div>

            <div className="border-t border-slate-100 pt-5 max-w-xs">
              <Input
                id="reminder-minutes"
                type="number"
                min={1}
                max={1440}
                label={t('notifications.preferences.defaultReminderLabel')}
                hint={t('notifications.preferences.defaultReminderHint')}
                defaultValue={data?.reminderMinutesBefore ?? 30}
                key={data?.reminderMinutesBefore ?? 'default'}
                onBlur={(e) => {
                  const value = Number(e.target.value);
                  if (Number.isInteger(value) && value >= 1 && value <= 1440) {
                    updateMutation.mutate({ reminderMinutesBefore: value });
                  }
                }}
                disabled={updateMutation.isPending || isLoading}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5 flex-wrap">
              <Clock className="h-4 w-4 text-[#6366F1] shrink-0" />
              <h2 className="text-sm font-semibold text-[#0F172A]">
                {t('notifications.dailyReminder.title')}
              </h2>
            </div>
            <Badge
              tone={isLinked ? 'success' : 'neutral'}
              className="shrink-0"
              aria-label={t('notifications.dailyReminder.statusLabel')}
            >
              {isLinked
                ? t('notifications.dailyReminder.connected')
                : t('notifications.dailyReminder.notConnected')}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#0F172A]">
                  {t('notifications.dailyReminder.title')}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t('notifications.dailyReminder.description')}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={dailyEnabled}
                aria-label={t('notifications.dailyReminder.toggleAriaLabel')}
                disabled={dailySaveMutation.isPending || isLoading}
                onClick={() => {
                  setDailyFeedback(null);
                  setDailyEnabledDraft(!dailyEnabled);
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#6366F1]/30 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  dailyEnabled ? 'bg-[#6366F1]' : 'bg-slate-200'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform duration-150 ${
                    dailyEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="border-t border-slate-100 pt-5 max-w-xs space-y-1.5">
              <label
                htmlFor="daily-reminder-time"
                className="block text-sm font-medium text-[#0F172A]"
              >
                {t('notifications.dailyReminder.timeLabel')}
              </label>
              <input
                id="daily-reminder-time"
                type="time"
                value={dailyTime}
                disabled={!dailyEnabled || dailySaveMutation.isPending || isLoading}
                onChange={(e) => {
                  setDailyFeedback(null);
                  setDailyTimeDraft(e.target.value);
                }}
                className="block w-full min-w-0 h-10 rounded-xl border border-slate-200 bg-white px-3 text-base sm:text-sm text-[#0F172A] shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#6366F1]/20 focus-visible:border-[#6366F1] disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
              />
              <p className="text-xs text-slate-500">
                {t('notifications.dailyReminder.timezone')}
              </p>
            </div>

            {!isLinked && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 flex items-start gap-2">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{t('notifications.dailyReminder.telegramRequiredHint')}</span>
              </div>
            )}

            {isLinked && !data?.telegramEnabled && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 flex items-start gap-2">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{t('notifications.dailyReminder.telegramDisabledHint')}</span>
              </div>
            )}

            {dailyFeedback && (
              <div
                role={dailyFeedback.type === 'error' ? 'alert' : 'status'}
                aria-live="polite"
                className={`rounded-xl border px-4 py-3 text-sm flex items-start gap-2 ${
                  dailyFeedback.type === 'error'
                    ? 'border-rose-200 bg-rose-50 text-rose-700'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                }`}
              >
                {dailyFeedback.type === 'error' ? (
                  <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
                )}
                <span>{t(dailyFeedback.messageKey)}</span>
              </div>
            )}

            <div className="flex items-center justify-end border-t border-slate-100 pt-4">
              <Button
                type="button"
                onClick={handleSaveDailyReminder}
                disabled={
                  !hasDailyChanges ||
                  !isDailyTimeValid ||
                  dailySaveMutation.isPending ||
                  isLoading
                }
              >
                {dailySaveMutation.isPending
                  ? t('notifications.dailyReminder.savingButton')
                  : t('notifications.dailyReminder.saveButton')}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5 flex-wrap">
              <Layers className="h-4 w-4 text-[#6366F1] shrink-0" />
              <h2 className="text-sm font-semibold text-[#0F172A]">
                {t('flashcards.reminderSettings.title')}
              </h2>
            </div>
            <Badge
              tone={isLinked ? 'success' : 'neutral'}
              className="shrink-0"
            >
              {isLinked
                ? t('notifications.dailyReminder.connected')
                : t('notifications.dailyReminder.notConnected')}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#0F172A]">
                  {t('flashcards.reminderSettings.title')}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t('flashcards.reminderSettings.description')}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={flashcardEnabled}
                aria-label={t('flashcards.reminderSettings.toggleAriaLabel')}
                disabled={flashcardSaveMutation.isPending || isLoading}
                onClick={() => {
                  setFlashcardFeedback(null);
                  setFlashcardEnabledDraft(!flashcardEnabled);
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#6366F1]/30 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  flashcardEnabled ? 'bg-[#6366F1]' : 'bg-slate-200'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform duration-150 ${
                    flashcardEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="border-t border-slate-100 pt-5 max-w-xs space-y-1.5">
              <label
                htmlFor="flashcard-reminder-time"
                className="block text-sm font-medium text-[#0F172A]"
              >
                {t('flashcards.reminderSettings.timeLabel')}
              </label>
              <input
                id="flashcard-reminder-time"
                type="time"
                value={flashcardTime}
                disabled={
                  !flashcardEnabled ||
                  flashcardSaveMutation.isPending ||
                  isLoading
                }
                onChange={(e) => {
                  setFlashcardFeedback(null);
                  setFlashcardTimeDraft(e.target.value);
                }}
                className="block w-full min-w-0 h-10 rounded-xl border border-slate-200 bg-white px-3 text-base sm:text-sm text-[#0F172A] shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#6366F1]/20 focus-visible:border-[#6366F1] disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
              />
              <p className="text-xs text-slate-500">
                {t('flashcards.reminderSettings.timezone')}
              </p>
              {!isFlashcardTimeValid && (
                <p className="text-xs text-rose-600">
                  {t('flashcards.reminderSettings.invalidTime')}
                </p>
              )}
            </div>

            {!isLinked && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 flex items-start gap-2">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <span>
                  {t('flashcards.reminderSettings.telegramRequiredHint')}
                </span>
              </div>
            )}

            {isLinked && !data?.telegramEnabled && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 flex items-start gap-2">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <span>
                  {t('flashcards.reminderSettings.telegramDisabledHint')}
                </span>
              </div>
            )}

            {flashcardFeedback && (
              <div
                role={flashcardFeedback.type === 'error' ? 'alert' : 'status'}
                aria-live="polite"
                className={`rounded-xl border px-4 py-3 text-sm flex items-start gap-2 ${
                  flashcardFeedback.type === 'error'
                    ? 'border-rose-200 bg-rose-50 text-rose-700'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                }`}
              >
                {flashcardFeedback.type === 'error' ? (
                  <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
                )}
                <span>{t(flashcardFeedback.messageKey)}</span>
              </div>
            )}

            <div className="flex items-center justify-end border-t border-slate-100 pt-4">
              <Button
                type="button"
                onClick={handleSaveFlashcardReminder}
                disabled={
                  !hasFlashcardChanges ||
                  !isFlashcardTimeValid ||
                  flashcardSaveMutation.isPending ||
                  isLoading
                }
              >
                {flashcardSaveMutation.isPending
                  ? t('flashcards.reminderSettings.savingButton')
                  : t('flashcards.reminderSettings.saveButton')}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5 flex-wrap">
              <Timer className="h-4 w-4 text-[#6366F1] shrink-0" />
              <h2 className="text-sm font-semibold text-[#0F172A]">
                {t('focus.notificationSettings.title')}
              </h2>
            </div>
            <Badge
              tone={isLinked ? 'success' : 'neutral'}
              className="shrink-0"
            >
              {isLinked
                ? t('notifications.dailyReminder.connected')
                : t('notifications.dailyReminder.notConnected')}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#0F172A]">
                  {t('focus.notificationSettings.title')}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t('focus.notificationSettings.description')}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={
                  data?.focusNotificationEnabled !== undefined
                    ? Boolean(data.focusNotificationEnabled)
                    : true
                }
                aria-label={t('focus.notificationSettings.toggleAriaLabel')}
                disabled={updateMutation.isPending || isLoading}
                onClick={() => {
                  const current =
                    data?.focusNotificationEnabled !== undefined
                      ? Boolean(data.focusNotificationEnabled)
                      : true;
                  updateMutation.mutate({
                    focusNotificationEnabled: !current,
                  });
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#6366F1]/30 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  (data?.focusNotificationEnabled !== undefined
                    ? Boolean(data.focusNotificationEnabled)
                    : true)
                    ? 'bg-[#6366F1]'
                    : 'bg-slate-200'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform duration-150 ${
                    (data?.focusNotificationEnabled !== undefined
                      ? Boolean(data.focusNotificationEnabled)
                      : true)
                      ? 'translate-x-6'
                      : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {!isLinked && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 flex items-start gap-2">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <span>
                  {t('focus.notificationSettings.telegramRequiredHint')}
                </span>
              </div>
            )}

            {isLinked && !data?.telegramEnabled && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 flex items-start gap-2">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <span>
                  {t('focus.notificationSettings.telegramDisabledHint')}
                </span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-sm font-semibold text-[#0F172A]">
                {t('notifications.telegram.title')}
              </h2>
              {hasActiveLinkFlow && (
                <Badge tone="indigo" className="gap-1.5">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  {t('notifications.telegram.waitingBadge')}
                </Badge>
              )}
            </div>
            <Badge tone={isLinked ? 'success' : 'neutral'} className="shrink-0">
              {isLinked
                ? t('notifications.telegram.connected')
                : t('notifications.telegram.notConnected')}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-slate-600">
              {t('notifications.telegram.instructionsPrefix')}{' '}
              <span className="font-medium text-[#0F172A]">
                {t('notifications.telegram.instructionsButton')}
              </span>{' '}
              {t('notifications.telegram.instructionsSuffix')}
            </p>

            {justConnected && isLinked && (
              <div
                className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 flex items-start gap-2"
                role="status"
                aria-live="polite"
              >
                <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{t('notifications.telegram.successMessage')}</span>
              </div>
            )}

            {linkErrorKey && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 flex items-start gap-2">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{t(linkErrorKey)}</span>
              </div>
            )}

            {isExpired && !linkErrorKey && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 flex items-start gap-2">
                <Clock className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{t('notifications.telegram.expiredNotice')}</span>
              </div>
            )}

            <div className="flex flex-wrap gap-2.5">
              {!isLinked && !hasActiveLinkFlow && (
                <Button
                  onClick={() => linkMutation.mutate()}
                  disabled={linkMutation.isPending}
                >
                  <Link2 className="h-4 w-4" />
                  {linkMutation.isPending
                    ? t('notifications.telegram.generating')
                    : t('notifications.telegram.generateButton')}
                </Button>
              )}

              {hasActiveLinkFlow && (
                <Button
                  variant="secondary"
                  onClick={() => linkMutation.mutate()}
                  disabled={linkMutation.isPending}
                >
                  <Link2 className="h-4 w-4" />
                  {linkMutation.isPending
                    ? t('notifications.telegram.generating')
                    : t('notifications.telegram.generateNewButton')}
                </Button>
              )}

              {isLinked && (
                <Button
                  variant="danger"
                  onClick={handleDisconnect}
                  disabled={disconnectMutation.isPending}
                >
                  <Unlink className="h-4 w-4" />
                  {disconnectMutation.isPending
                    ? t('notifications.telegram.disconnecting')
                    : t('notifications.telegram.disconnectButton')}
                </Button>
              )}
            </div>

            {confirmDisconnect && isLinked && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
                role="dialog"
                aria-modal="true"
                aria-labelledby="disconnect-telegram-title"
              >
                <button
                  type="button"
                  className="absolute inset-0 bg-slate-900/40"
                  aria-label={t('notifications.telegram.disconnectDialog.closeAriaLabel')}
                  onClick={handleCancelDisconnect}
                />
                <div className="relative w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-[0_20px_40px_-12px_rgba(15,23,42,0.25)] p-5 space-y-4">
                  <div>
                    <p id="disconnect-telegram-title" className="text-base font-semibold text-[#0F172A]">
                      {t('notifications.telegram.disconnectDialog.title')}
                    </p>
                    <p className="text-sm text-slate-600 mt-1.5">
                      {t('notifications.telegram.disconnectDialog.description')}
                    </p>
                  </div>
                  <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                    <Button
                      variant="secondary"
                      onClick={handleCancelDisconnect}
                      disabled={disconnectMutation.isPending}
                    >
                      {t('notifications.telegram.disconnectDialog.cancel')}
                    </Button>
                    <Button
                      variant="danger"
                      onClick={handleConfirmDisconnect}
                      disabled={disconnectMutation.isPending}
                    >
                      {disconnectMutation.isPending
                        ? t('notifications.telegram.disconnecting')
                        : t('notifications.telegram.disconnectDialog.confirm')}
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {hasActiveLinkFlow && telegramDeepLink && (
              <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-4 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#0F172A]">
                      {t('notifications.telegram.tokenCard.title')}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {t('notifications.telegram.tokenCard.instructionsPrefix')}{' '}
                      <span className="font-medium">
                        {t('notifications.telegram.tokenCard.instructionsButton')}
                      </span>
                      , {t('notifications.telegram.tokenCard.instructionsSuffix')}
                    </p>
                  </div>
                  <Badge tone="warning" className="shrink-0 gap-1.5">
                    <Clock className="h-3 w-3" />
                    {timeLeftLabel}
                  </Badge>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <code className="flex-1 min-w-0 text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 break-all text-slate-700">
                    {activeToken}
                  </code>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleCopyToken}
                    className="sm:self-start shrink-0"
                    aria-label={t('notifications.telegram.tokenCard.copyAriaLabel')}
                  >
                    <Copy className="h-4 w-4" />
                    {copyStatus === 'copied'
                      ? t('notifications.telegram.tokenCard.copied')
                      : t('notifications.telegram.tokenCard.copyButton')}
                  </Button>
                </div>

                {copyStatus === 'error' && (
                  <p className="text-xs text-rose-600">
                    {t('notifications.telegram.tokenCard.copyError')}
                  </p>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                  <a
                    href={telegramDeepLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center font-medium transition-all duration-150 ease-out focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#6366F1]/30 h-10 px-4 text-sm rounded-xl gap-2 bg-[#6366F1] text-white hover:bg-[#4F46E5] shadow-xs"
                  >
                    <ExternalLink className="h-4 w-4" />
                    {t('notifications.telegram.tokenCard.openTelegram')}
                  </a>
                  <p className="text-xs text-slate-500">
                    {t('notifications.telegram.tokenCard.expiresAt', {
                      time: formatDateTime(expiresAt, currentLang),
                    })}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-3">
                  <p className="text-xs text-slate-500 flex items-center gap-1.5">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6366F1] shrink-0" />
                    <span>{t('notifications.telegram.tokenCard.polling')}</span>
                  </p>
                  <button
                    type="button"
                    onClick={handleCancelLinkFlow}
                    className="text-xs font-medium text-slate-500 hover:text-[#0F172A] transition-colors cursor-pointer shrink-0"
                  >
                    {t('notifications.telegram.tokenCard.cancel')}
                  </button>
                </div>
              </div>
            )}

            {isLinked && !hasActiveLinkFlow && (
              <p className="text-xs text-slate-500">
                {t('notifications.telegram.linkedDescription')}
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
