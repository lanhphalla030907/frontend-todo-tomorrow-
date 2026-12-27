import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Bell,
  Check,
  Flame,
  Plus,
  Search,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  checkInHabit,
  createHabit,
  getOverallHabitStats,
  getTodayHabits,
  habitsKeys,
  listHabits,
  undoHabitCheckIn,
  updateHabit,
} from '../api/habits.js';
import { formatNumber } from '../utils/formatters.js';
import {
  HABIT_CATEGORIES,
  HABIT_CATEGORY_BADGE_TONES,
  getPhnomPenhTodayString,
} from '../utils/habits.js';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  PageHeader,
} from '../components/ui/index.js';
import { HabitEditorModal } from '../components/habits/HabitEditorModal.jsx';
import { HabitIcon } from '../components/habits/HabitIcon.jsx';

export function HabitsPage() {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.resolvedLanguage || i18n.language;
  const queryClient = useQueryClient();
  const todayStr = getPhnomPenhTodayString();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [archivedFilter, setArchivedFilter] = useState('active'); // active | archived | all
  const [page, setPage] = useState(1);
  const [editorState, setEditorState] = useState({
    open: false,
    mode: 'create',
    habit: null,
  });
  const [editorError, setEditorError] = useState('');
  const [checkInError, setCheckInError] = useState('');
  const [pendingCheckInId, setPendingCheckInId] = useState(null);

  const statsQuery = useQuery({
    queryKey: habitsKeys.stats(),
    queryFn: getOverallHabitStats,
  });

  const todayQuery = useQuery({
    queryKey: habitsKeys.today(todayStr),
    queryFn: () => getTodayHabits(todayStr),
  });

  const listParams = useMemo(() => {
    const params = { page, limit: 20 };
    if (search.trim()) params.search = search.trim();
    if (category) params.category = category;
    if (archivedFilter === 'active') params.archived = false;
    if (archivedFilter === 'archived') params.archived = true;
    return params;
  }, [page, search, category, archivedFilter]);

  const listQuery = useQuery({
    queryKey: habitsKeys.list(listParams),
    queryFn: () => listHabits(listParams),
    placeholderData: (prev) => prev,
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: habitsKeys.all });
  };

  const createMutation = useMutation({
    mutationFn: createHabit,
    onSuccess: () => {
      invalidateAll();
      setEditorError('');
      setEditorState({ open: false, mode: 'create', habit: null });
    },
    onError: (err) => {
      const msg = err?.response?.data?.message;
      setEditorError(
        Array.isArray(msg) ? msg.join(', ') : msg || t('habits.form.saveError'),
      );
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => updateHabit(id, payload),
    onSuccess: () => {
      invalidateAll();
      setEditorError('');
      setEditorState({ open: false, mode: 'create', habit: null });
    },
    onError: (err) => {
      const msg = err?.response?.data?.message;
      setEditorError(
        Array.isArray(msg) ? msg.join(', ') : msg || t('habits.form.saveError'),
      );
    },
  });

  const toggleCheckInMutation = useMutation({
    mutationFn: async ({ habitId, completed }) => {
      if (completed) {
        return undoHabitCheckIn(habitId, todayStr);
      }
      return checkInHabit(habitId, { date: todayStr });
    },
    onMutate: ({ habitId }) => {
      setCheckInError('');
      setPendingCheckInId(habitId);
    },
    onSuccess: () => {
      invalidateAll();
    },
    onError: (err) => {
      if (err?.response?.status === 409) {
        setCheckInError(t('habits.duplicateCheckInError'));
        invalidateAll();
        return;
      }
      setCheckInError(t('habits.checkInError'));
    },
    onSettled: () => {
      setPendingCheckInId(null);
    },
  });

  const overallStats = statsQuery.data ?? {
    scheduledToday: 0,
    completedToday: 0,
    completionRateToday: 0,
    longestActiveStreak: 0,
    activeHabits: 0,
  };
  const todayHabits = todayQuery.data?.habits ?? [];
  const habits = listQuery.data?.data ?? [];
  const pagination = listQuery.data?.pagination ?? {
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  };

  const hasFilters = Boolean(
    search.trim() || category || archivedFilter !== 'active',
  );

  const handleToggleCheckIn = (habit) => {
    if (pendingCheckInId === habit.id || toggleCheckInMutation.isPending) {
      return;
    }
    toggleCheckInMutation.mutate({
      habitId: habit.id,
      completed: Boolean(habit.completed),
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('habits.title')}
        description={t('habits.description')}
        actions={
          <Button
            size="sm"
            onClick={() => {
              setEditorError('');
              setEditorState({ open: true, mode: 'create', habit: null });
            }}
          >
            <Plus className="h-4 w-4" />
            {t('habits.createHabit')}
          </Button>
        }
      />

      {(statsQuery.isError || todayQuery.isError || listQuery.isError) && (
        <Card className="border-rose-200 bg-rose-50/50">
          <CardContent className="py-3.5 text-sm text-rose-700 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{t('habits.loadError')}</span>
          </CardContent>
        </Card>
      )}

      {checkInError && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 flex items-center gap-2"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{checkInError}</span>
        </div>
      )}

      {/* Summary KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-slate-500">
                {t('habits.stats.todayProgress')}
              </p>
              <p className="mt-1 text-xl font-semibold text-[#0F172A]">
                {t('habits.stats.completedCount', {
                  completed: formatNumber(
                    overallStats.completedToday,
                    currentLang,
                  ),
                  total: formatNumber(overallStats.scheduledToday, currentLang),
                })}
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-[#EEF2FF] text-[#6366F1] flex items-center justify-center shrink-0">
              <Target className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-slate-500">
                {t('habits.stats.completionRate')}
              </p>
              <p className="mt-1 text-2xl font-semibold text-[#0F172A]">
                {formatNumber(overallStats.completionRateToday, currentLang)}%
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <TrendingUp className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-slate-500">
                {t('habits.stats.currentStreak')}
              </p>
              <p className="mt-1 text-2xl font-semibold text-[#0F172A]">
                {t('habits.stats.streakDays', {
                  count: overallStats.longestActiveStreak,
                })}
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Flame className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-slate-500">
                {t('habits.stats.activeHabits')}
              </p>
              <p className="mt-1 text-2xl font-semibold text-[#0F172A]">
                {formatNumber(overallStats.activeHabits, currentLang)}
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Sparkles className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Today's scheduled habits */}
      <Card>
        <CardHeader>
          <h2 className="text-sm font-semibold text-[#0F172A]">
            {t('habits.sections.today')}
          </h2>
          <Badge tone="indigo">
            {formatNumber(overallStats.completedToday, currentLang)}/
            {formatNumber(overallStats.scheduledToday, currentLang)}
          </Badge>
        </CardHeader>
        <CardContent className="p-0">
          {todayQuery.isLoading ? (
            <div className="p-5 space-y-3">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-14 rounded-xl bg-slate-100 animate-pulse"
                />
              ))}
            </div>
          ) : todayHabits.length === 0 ? (
            <EmptyState
              icon={Sparkles}
              title={t('habits.emptyTodayTitle')}
              description={t('habits.emptyTodayDescription')}
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {todayHabits.map((habit) => {
                const isBusy = pendingCheckInId === habit.id;
                return (
                  <li
                    key={habit.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-9 w-9 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0">
                        <HabitIcon
                          icon={habit.icon}
                          color={habit.color || '#6366F1'}
                        />
                      </div>
                      <div className="min-w-0">
                        <Link
                          to={`/habits/${habit.id}`}
                          className={`block text-sm font-medium truncate hover:text-[#4F46E5] ${
                            habit.completed
                              ? 'line-through text-slate-400'
                              : 'text-[#0F172A]'
                          }`}
                        >
                          {habit.title}
                        </Link>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1 text-amber-600 font-medium">
                            <Flame className="h-3 w-3" />
                            {formatNumber(
                              habit.stats?.currentStreak ?? 0,
                              currentLang,
                            )}
                          </span>
                          <span>
                            {t(`habits.categories.${habit.category}`)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleCheckIn(habit)}
                      className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-50 shrink-0 ${
                        habit.completed
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-white border-slate-200 text-[#0F172A] hover:border-[#6366F1] hover:text-[#4F46E5]'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      {habit.completed
                        ? t('habits.undoCheckIn')
                        : t('habits.checkIn')}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* All habits with search & filters */}
      <Card>
        <CardHeader className="flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold text-[#0F172A]">
            {t('habits.sections.allHabits')}
          </h2>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategory('');
                setArchivedFilter('active');
                setPage(1);
              }}
              className="text-xs font-medium text-[#6366F1] hover:text-[#4F46E5] cursor-pointer self-start sm:self-auto"
            >
              {t('habits.clearFilters')}
            </button>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={t('habits.searchPlaceholder')}
                aria-label={t('habits.searchPlaceholder')}
                className="block w-full h-10 rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-[#0F172A] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#6366F1]/20 focus-visible:border-[#6366F1]"
              />
            </div>

            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              aria-label={t('habits.allCategories')}
              className="block w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-[#0F172A]"
            >
              <option value="">{t('habits.allCategories')}</option>
              {HABIT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {t(`habits.categories.${cat}`)}
                </option>
              ))}
            </select>

            <div className="grid grid-cols-3 rounded-xl border border-slate-200 bg-slate-50 p-0.5">
              {['active', 'archived', 'all'].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setArchivedFilter(opt);
                    setPage(1);
                  }}
                  className={`rounded-lg text-xs font-medium py-1.5 transition-colors cursor-pointer ${
                    archivedFilter === opt
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-slate-500 hover:text-[#0F172A]'
                  }`}
                >
                  {opt === 'active'
                    ? t('habits.filterActive')
                    : opt === 'archived'
                      ? t('habits.filterArchived')
                      : t('habits.filterAll')}
                </button>
              ))}
            </div>
          </div>

          {listQuery.isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-32 rounded-2xl bg-slate-100 animate-pulse"
                />
              ))}
            </div>
          ) : habits.length === 0 ? (
            <EmptyState
              icon={Target}
              title={
                hasFilters
                  ? t('habits.emptyFilteredTitle')
                  : t('habits.emptyTitle')
              }
              description={
                hasFilters
                  ? t('habits.emptyFilteredDescription')
                  : t('habits.emptyDescription')
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {habits.map((habit) => (
                <Link
                  key={habit.id}
                  to={`/habits/${habit.id}`}
                  className="block rounded-2xl border border-slate-200/90 bg-white p-4 hover:border-slate-300 transition-colors space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-10 w-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0">
                        <HabitIcon
                          icon={habit.icon}
                          color={habit.color || '#6366F1'}
                          className="h-5 w-5"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0F172A] truncate">
                          {habit.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          {habit.frequency === 'DAILY'
                            ? t('habits.frequencies.DAILY')
                            : (habit.scheduledDays || [])
                                .map((d) => t(`habits.weekdays.short.${d}`))
                                .join(', ')}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {habit.archivedAt && (
                        <Badge tone="neutral">
                          {t('habits.archivedBadge')}
                        </Badge>
                      )}
                      <Badge
                        tone={
                          HABIT_CATEGORY_BADGE_TONES[habit.category] ||
                          'neutral'
                        }
                      >
                        {t(`habits.categories.${habit.category}`)}
                      </Badge>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-xs">
                    <div>
                      <p className="text-slate-400">
                        {t('habits.stats.currentStreak')}
                      </p>
                      <p className="font-semibold text-[#0F172A]">
                        {t('habits.stats.streakDays', {
                          count: habit.stats?.currentStreak ?? 0,
                        })}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">
                        {t('habits.stats.longestStreak')}
                      </p>
                      <p className="font-semibold text-[#0F172A]">
                        {t('habits.stats.streakDays', {
                          count: habit.stats?.longestStreak ?? 0,
                        })}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">
                        {t('habits.stats.completionRate')}
                      </p>
                      <p className="font-semibold text-[#0F172A]">
                        {formatNumber(
                          habit.stats?.completionRate ?? 0,
                          currentLang,
                        )}
                        %
                      </p>
                    </div>
                  </div>

                  {habit.reminderEnabled && habit.reminderTime && (
                    <p className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                      <Bell className="h-3 w-3" />
                      {t('habits.reminderBadge', { time: habit.reminderTime })}
                    </p>
                  )}
                </Link>
              ))}
            </div>
          )}

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-100">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={pagination.page <= 1}
              >
                {t('habits.previousPage')}
              </Button>
              <span className="text-xs text-slate-500">
                {t('habits.pageIndicator', {
                  page: formatNumber(pagination.page, currentLang),
                  totalPages: formatNumber(pagination.totalPages, currentLang),
                })}
              </span>
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  setPage((p) => Math.min(pagination.totalPages, p + 1))
                }
                disabled={pagination.page >= pagination.totalPages}
              >
                {t('habits.nextPage')}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {editorState.open && (
        <HabitEditorModal
          mode={editorState.mode}
          initialHabit={editorState.habit}
          isSubmitting={createMutation.isPending || updateMutation.isPending}
          submitError={editorError}
          onClose={() => {
            setEditorError('');
            setEditorState({ open: false, mode: 'create', habit: null });
          }}
          onSubmit={(payload) => {
            if (editorState.mode === 'edit' && editorState.habit) {
              updateMutation.mutate({ id: editorState.habit.id, payload });
            } else {
              createMutation.mutate(payload);
            }
          }}
        />
      )}
    </div>
  );
}
