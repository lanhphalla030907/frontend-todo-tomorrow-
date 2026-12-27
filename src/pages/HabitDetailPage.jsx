import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Archive,
  ArrowLeft,
  Bell,
  Flame,
  Pencil,
  RotateCcw,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  archiveHabit,
  getHabit,
  getHabitHistory,
  habitsKeys,
  updateHabit,
} from '../api/habits.js';
import { formatDateTime, formatNumber } from '../utils/formatters.js';
import { HABIT_CATEGORY_BADGE_TONES } from '../utils/habits.js';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
} from '../components/ui/index.js';
import { HabitEditorModal } from '../components/habits/HabitEditorModal.jsx';
import { HabitHistoryCalendar } from '../components/habits/HabitHistoryCalendar.jsx';
import { HabitIcon } from '../components/habits/HabitIcon.jsx';

export function HabitDetailPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const { t, i18n } = useTranslation();
  const currentLang = i18n.resolvedLanguage || i18n.language;

  const [isEditing, setIsEditing] = useState(false);
  const [editError, setEditError] = useState('');
  const [confirmArchive, setConfirmArchive] = useState(false);

  const habitQuery = useQuery({
    queryKey: habitsKeys.detail(id),
    queryFn: () => getHabit(id),
    enabled: Boolean(id),
  });

  const historyQuery = useQuery({
    queryKey: habitsKeys.history(id, { page: 1, limit: 100 }),
    queryFn: () => getHabitHistory(id, { page: 1, limit: 100 }),
    enabled: Boolean(id),
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: habitsKeys.all });
  };

  const updateMutation = useMutation({
    mutationFn: (payload) => updateHabit(id, payload),
    onSuccess: () => {
      invalidateAll();
      setEditError('');
      setIsEditing(false);
    },
    onError: (err) => {
      const msg = err?.response?.data?.message;
      setEditError(
        Array.isArray(msg) ? msg.join(', ') : msg || t('habits.form.saveError'),
      );
    },
  });

  const archiveMutation = useMutation({
    mutationFn: () => archiveHabit(id),
    onSuccess: () => {
      invalidateAll();
      setConfirmArchive(false);
    },
  });

  const restoreMutation = useMutation({
    mutationFn: () => updateHabit(id, { archived: false }),
    onSuccess: invalidateAll,
  });

  if (habitQuery.isLoading) {
    return (
      <div className="max-w-3xl space-y-4">
        <div className="h-5 w-32 rounded-lg bg-slate-200/70 animate-pulse" />
        <Card>
          <CardContent className="p-6 space-y-4">
            <div className="h-8 w-1/2 rounded-lg bg-slate-200/70 animate-pulse" />
            <div className="h-40 rounded-xl bg-slate-100 animate-pulse" />
          </CardContent>
        </Card>
      </div>
    );
  }

  const habit = habitQuery.data;

  if (habitQuery.isError || !habit) {
    return (
      <div className="max-w-3xl space-y-4">
        <Link
          to="/habits"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0F172A]"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('habits.detail.backToList')}
        </Link>
        <Card className="border-rose-200 bg-rose-50/40">
          <CardContent className="py-10 flex flex-col items-center text-center gap-3">
            <AlertCircle className="h-8 w-8 text-rose-500" />
            <h1 className="text-lg font-semibold text-[#0F172A]">
              {t('habits.detail.notFoundTitle')}
            </h1>
            <p className="text-sm text-slate-600 max-w-md">
              {t('habits.detail.notFoundDescription')}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const completions = historyQuery.data?.data ?? [];
  const completedDates = completions.map((c) => c.completedDate);
  const stats = habit.stats ?? {
    currentStreak: 0,
    longestStreak: 0,
    completionRate: 0,
    totalCompletions: 0,
  };

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/habits"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0F172A]"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('habits.detail.backToList')}
        </Link>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setEditError('');
              setIsEditing(true);
            }}
          >
            <Pencil className="h-4 w-4" />
            {t('habits.editHabit')}
          </Button>
          {habit.archivedAt ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => restoreMutation.mutate()}
              disabled={restoreMutation.isPending}
            >
              <RotateCcw className="h-4 w-4" />
              {t('habits.restoreHabit')}
            </Button>
          ) : (
            <Button
              variant="danger"
              size="sm"
              onClick={() => setConfirmArchive(true)}
            >
              <Archive className="h-4 w-4" />
              {t('habits.archiveHabit')}
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardContent className="p-6 space-y-4">
          <div className="flex items-start gap-4">
            <div className="h-12 w-12 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0">
              <HabitIcon
                icon={habit.icon}
                color={habit.color || '#6366F1'}
                className="h-6 w-6"
              />
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-semibold text-[#0F172A]">
                  {habit.title}
                </h1>
                {habit.archivedAt && (
                  <Badge tone="neutral">{t('habits.archivedBadge')}</Badge>
                )}
              </div>
              {habit.description && (
                <p className="text-sm text-slate-600">{habit.description}</p>
              )}
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-slate-500">
                <Badge
                  tone={HABIT_CATEGORY_BADGE_TONES[habit.category] || 'neutral'}
                >
                  {t(`habits.categories.${habit.category}`)}
                </Badge>
                <span>
                  {t('habits.detail.scheduleLabel')}:{' '}
                  {habit.frequency === 'DAILY'
                    ? t('habits.frequencies.DAILY')
                    : (habit.scheduledDays || [])
                        .map((d) => t(`habits.weekdays.short.${d}`))
                        .join(', ')}
                </span>
                <span>
                  {t('habits.detail.startDateLabel')}: {habit.startDate}
                </span>
                {habit.reminderEnabled && habit.reminderTime && (
                  <span className="inline-flex items-center gap-1">
                    <Bell className="h-3 w-3" />
                    {t('habits.reminderBadge', { time: habit.reminderTime })}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-100">
            <div>
              <p className="text-xs text-slate-500">
                {t('habits.stats.currentStreak')}
              </p>
              <p className="mt-0.5 text-lg font-semibold text-[#0F172A] inline-flex items-center gap-1">
                <Flame className="h-4 w-4 text-amber-500" />
                {t('habits.stats.streakDays', { count: stats.currentStreak })}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">
                {t('habits.stats.longestStreak')}
              </p>
              <p className="mt-0.5 text-lg font-semibold text-[#0F172A]">
                {t('habits.stats.streakDays', { count: stats.longestStreak })}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">
                {t('habits.stats.completionRate')}
              </p>
              <p className="mt-0.5 text-lg font-semibold text-[#0F172A]">
                {formatNumber(stats.completionRate, currentLang)}%
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">
                {t('habits.stats.totalCompletions')}
              </p>
              <p className="mt-0.5 text-lg font-semibold text-[#0F172A]">
                {formatNumber(stats.totalCompletions, currentLang)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-sm font-semibold text-[#0F172A]">
            {t('habits.detail.historyTitle')}
          </h2>
        </CardHeader>
        <CardContent>
          {historyQuery.isError ? (
            <p className="text-sm text-rose-600">
              {t('habits.detail.historyError')}
            </p>
          ) : (
            <HabitHistoryCalendar
              habit={habit}
              completedDates={completedDates}
            />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-sm font-semibold text-[#0F172A]">
            {t('habits.detail.recentActivityTitle')}
          </h2>
        </CardHeader>
        <CardContent>
          {completions.length === 0 ? (
            <p className="text-sm text-slate-500">
              {t('habits.detail.recentActivityEmpty')}
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 -mx-5 sm:-mx-6">
              {completions.slice(0, 10).map((entry) => (
                <li
                  key={entry.id}
                  className="px-5 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                >
                  <div>
                    <p className="text-sm font-medium text-[#0F172A]">
                      {entry.completedDate}
                    </p>
                    {entry.note && (
                      <p className="text-xs text-slate-500">{entry.note}</p>
                    )}
                  </div>
                  <span className="text-xs text-slate-400">
                    {formatDateTime(entry.createdAt, currentLang)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {isEditing && (
        <HabitEditorModal
          mode="edit"
          initialHabit={habit}
          isSubmitting={updateMutation.isPending}
          submitError={editError}
          onClose={() => {
            setEditError('');
            setIsEditing(false);
          }}
          onSubmit={(payload) => updateMutation.mutate(payload)}
        />
      )}

      {confirmArchive && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <button
            type="button"
            className="absolute inset-0 bg-slate-900/40"
            aria-label={t('common.close')}
            onClick={() => {
              if (!archiveMutation.isPending) setConfirmArchive(false);
            }}
          />
          <div className="relative w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-xl">
            <h2 className="text-base font-semibold text-[#0F172A]">
              {t('habits.archiveModal.title')}
            </h2>
            <p className="text-sm text-slate-600">
              {t('habits.archiveModal.description')}
            </p>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <Button
                variant="secondary"
                onClick={() => setConfirmArchive(false)}
                disabled={archiveMutation.isPending}
              >
                {t('habits.archiveModal.cancel')}
              </Button>
              <Button
                variant="danger"
                onClick={() => archiveMutation.mutate()}
                disabled={archiveMutation.isPending}
              >
                {archiveMutation.isPending
                  ? t('habits.archiveModal.archiving')
                  : t('habits.archiveModal.confirm')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
