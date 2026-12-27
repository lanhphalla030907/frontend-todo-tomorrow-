import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  BarChart3,
  CalendarRange,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Flame,
  Layers,
  Timer,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTranslation } from 'react-i18next';
import { getWeeklySummary, weeklyReviewKeys } from '../api/weeklyReview.js';
import { formatNumber } from '../utils/formatters.js';
import {
  formatShortWeekdayDate,
  getCurrentWeekMonday,
  shiftDateString,
} from '../utils/weeklyReview.js';
import { RATING_BADGE_TONES } from '../utils/flashcards.js';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  PageHeader,
} from '../components/ui/index.js';
import { WeeklyReflectionSection } from '../components/weeklyReview/WeeklyReflectionSection.jsx';

const RATING_KEYS = ['AGAIN', 'HARD', 'GOOD', 'EASY'];

export function WeeklyReviewPage() {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.resolvedLanguage || i18n.language;

  const currentWeekMonday = useMemo(() => getCurrentWeekMonday(), []);
  const [selectedWeekStart, setSelectedWeekStart] = useState(currentWeekMonday);

  const isCurrentOrFutureWeek = selectedWeekStart >= currentWeekMonday;

  const summaryQuery = useQuery({
    queryKey: weeklyReviewKeys.summary(selectedWeekStart),
    queryFn: () => getWeeklySummary(selectedWeekStart),
    placeholderData: (prev) => prev,
  });

  const data = summaryQuery.data;
  const weekEnd = data?.weekEnd ?? shiftDateString(selectedWeekStart, 6);
  const tasks = data?.tasks ?? {
    totalDue: 0,
    completed: 0,
    incomplete: 0,
    overdue: 0,
    completionRate: 0,
  };
  const habits = data?.habits ?? {
    scheduledOccurrences: 0,
    completedOccurrences: 0,
    missedOccurrences: 0,
    weeklyConsistency: 0,
  };
  const focus = data?.focus ?? {
    totalFocusMinutes: 0,
    completedSessions: 0,
    averageSessionSeconds: 0,
    dailyGoalTargetMinutes: 120,
    dailyGoalEnabled: true,
    daysGoalAchieved: 0,
    byDay: [],
  };
  const flashcards = data?.flashcards ?? {
    totalReviews: 0,
    uniqueCardsReviewed: 0,
    ratingDistribution: { AGAIN: 0, HARD: 0, GOOD: 0, EASY: 0 },
    byDay: [],
  };
  const dailyActivity = data?.dailyActivity ?? [];

  const isCompletelyEmpty =
    Boolean(data) &&
    tasks.totalDue === 0 &&
    habits.scheduledOccurrences === 0 &&
    focus.completedSessions === 0 &&
    flashcards.totalReviews === 0;

  const topFocusDay = useMemo(() => {
    let best = null;
    for (const d of dailyActivity) {
      if (
        !d.isFuture &&
        d.focusMinutes > 0 &&
        (!best || d.focusMinutes > best.focusMinutes)
      ) {
        best = d;
      }
    }
    return best;
  }, [dailyActivity]);

  const chartData = useMemo(
    () =>
      dailyActivity.map((d) => ({
        date: d.date,
        label: formatShortWeekdayDate(d.date, currentLang),
        focusMinutes: d.focusMinutes,
        tasksCompleted: d.tasksCompleted,
        habitsCompleted: d.habitsCompleted,
        flashcardReviews: d.flashcardReviews,
      })),
    [dailyActivity, currentLang],
  );

  const avgFocusMinutes = Math.round((focus.averageSessionSeconds ?? 0) / 60);

  const handlePrevWeek = () => {
    setSelectedWeekStart((prev) => shiftDateString(prev, -7));
  };

  const handleNextWeek = () => {
    setSelectedWeekStart((prev) => {
      const next = shiftDateString(prev, 7);
      return next > currentWeekMonday ? currentWeekMonday : next;
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('weeklyReview.title')}
        description={t('weeklyReview.description')}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handlePrevWeek}
              aria-label={t('weeklyReview.prevWeek')}
            >
              <ChevronLeft className="h-4 w-4" />
              <span className="hidden sm:inline">{t('weeklyReview.prevWeek')}</span>
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={selectedWeekStart === currentWeekMonday}
              onClick={() => setSelectedWeekStart(currentWeekMonday)}
            >
              {t('weeklyReview.currentWeek')}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isCurrentOrFutureWeek}
              onClick={handleNextWeek}
              aria-label={t('weeklyReview.nextWeek')}
            >
              <span className="hidden sm:inline">{t('weeklyReview.nextWeek')}</span>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        }
      />

      {/* Selected week range badge */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5 font-medium text-[#0F172A]">
          <CalendarRange className="h-4 w-4 text-[#6366F1]" />
          {selectedWeekStart} — {weekEnd}
        </span>
        <span>
          {t('weeklyReview.timezone', {
            timezone: data?.timezone ?? 'Asia/Phnom_Penh',
          })}
        </span>
      </div>

      {summaryQuery.isError && (
        <Card className="border-rose-200 bg-rose-50/50">
          <CardContent className="py-4 flex flex-wrap items-center justify-between gap-3 text-sm text-rose-700">
            <span className="inline-flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {t('weeklyReview.loadError')}
            </span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => summaryQuery.refetch()}
            >
              {t('weeklyReview.retry')}
            </Button>
          </CardContent>
        </Card>
      )}

      {summaryQuery.isLoading && !data ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-44 rounded-2xl bg-slate-200/70 animate-pulse"
              />
            ))}
          </div>
          <div className="h-72 rounded-2xl bg-slate-200/70 animate-pulse" />
        </div>
      ) : (
        <>
          {/* 4 overview cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {/* Tasks */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <CheckSquare className="h-4 w-4 text-[#6366F1]" />
                  <h2 className="text-sm font-semibold text-[#0F172A]">
                    {t('weeklyReview.tasks.title')}
                  </h2>
                </div>
                <Badge tone="indigo">
                  {formatNumber(tasks.completionRate, currentLang)}%
                </Badge>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">{t('weeklyReview.tasks.totalDue')}</span>
                  <span className="font-semibold text-[#0F172A]">{formatNumber(tasks.totalDue, currentLang)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{t('weeklyReview.tasks.completed')}</span>
                  <span className="font-semibold text-emerald-700">{formatNumber(tasks.completed, currentLang)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{t('weeklyReview.tasks.incomplete')}</span>
                  <span className="font-semibold text-[#0F172A]">{formatNumber(tasks.incomplete, currentLang)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{t('weeklyReview.tasks.overdue')}</span>
                  <span className="font-semibold text-rose-600">{formatNumber(tasks.overdue, currentLang)}</span>
                </div>
                <p className="pt-2 border-t border-slate-100 text-[11px] text-slate-400">
                  {t('weeklyReview.tasks.scheduledNote')}
                </p>
              </CardContent>
            </Card>

            {/* Habits */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Flame className="h-4 w-4 text-amber-500" />
                  <h2 className="text-sm font-semibold text-[#0F172A]">
                    {t('weeklyReview.habits.title')}
                  </h2>
                </div>
                <Badge tone="warning">
                  {formatNumber(habits.weeklyConsistency, currentLang)}%
                </Badge>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">{t('weeklyReview.habits.scheduled')}</span>
                  <span className="font-semibold text-[#0F172A]">{formatNumber(habits.scheduledOccurrences, currentLang)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{t('weeklyReview.habits.completed')}</span>
                  <span className="font-semibold text-emerald-700">{formatNumber(habits.completedOccurrences, currentLang)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{t('weeklyReview.habits.missed')}</span>
                  <span className="font-semibold text-rose-600">{formatNumber(habits.missedOccurrences, currentLang)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{t('weeklyReview.habits.consistency')}</span>
                  <span className="font-semibold text-[#0F172A]">{formatNumber(habits.weeklyConsistency, currentLang)}%</span>
                </div>
              </CardContent>
            </Card>

            {/* Focus */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Timer className="h-4 w-4 text-[#6366F1]" />
                  <h2 className="text-sm font-semibold text-[#0F172A]">
                    {t('weeklyReview.focus.title')}
                  </h2>
                </div>
                <Badge tone="success">
                  {t('weeklyReview.focus.minutesValue', {
                    count: focus.totalFocusMinutes,
                  })}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">{t('weeklyReview.focus.totalMinutes')}</span>
                  <span className="font-semibold text-[#0F172A]">
                    {t('weeklyReview.focus.minutesValue', { count: focus.totalFocusMinutes })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{t('weeklyReview.focus.completedSessions')}</span>
                  <span className="font-semibold text-[#0F172A]">{formatNumber(focus.completedSessions, currentLang)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{t('weeklyReview.focus.averageDuration')}</span>
                  <span className="font-semibold text-[#0F172A]">
                    {t('weeklyReview.focus.minutesValue', { count: avgFocusMinutes })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{t('weeklyReview.focus.daysGoalAchieved')}</span>
                  <span className="font-semibold text-[#0F172A]">
                    {focus.dailyGoalEnabled
                      ? `${formatNumber(focus.daysGoalAchieved, currentLang)} / 7`
                      : t('weeklyReview.focus.goalDisabled')}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Flashcards */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-[#6366F1]" />
                  <h2 className="text-sm font-semibold text-[#0F172A]">
                    {t('weeklyReview.flashcards.title')}
                  </h2>
                </div>
                <Badge tone="indigo">
                  {formatNumber(flashcards.totalReviews, currentLang)}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">{t('weeklyReview.flashcards.totalReviews')}</span>
                  <span className="font-semibold text-[#0F172A]">{formatNumber(flashcards.totalReviews, currentLang)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{t('weeklyReview.flashcards.uniqueCards')}</span>
                  <span className="font-semibold text-[#0F172A]">{formatNumber(flashcards.uniqueCardsReviewed, currentLang)}</span>
                </div>
                <div className="pt-1 border-t border-slate-100">
                  <p className="text-[11px] text-slate-400 mb-1.5">
                    {t('weeklyReview.flashcards.ratingsTitle')}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {RATING_KEYS.map((rating) => (
                      <Badge key={rating} tone={RATING_BADGE_TONES[rating] || 'neutral'}>
                        {t(`flashcards.ratings.${rating}`)}: {formatNumber(flashcards.ratingDistribution?.[rating] ?? 0, currentLang)}
                      </Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {isCompletelyEmpty ? (
            <Card>
              <CardContent className="py-10">
                <EmptyState
                  icon={BarChart3}
                  title={t('weeklyReview.emptyTitle')}
                  description={t('weeklyReview.emptyDescription')}
                />
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Simple factual highlights */}
              <Card>
                <CardHeader>
                  <h2 className="text-sm font-semibold text-[#0F172A]">
                    {t('weeklyReview.insights.title')}
                  </h2>
                </CardHeader>
                <CardContent className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                    <p className="text-xs text-slate-500">{t('weeklyReview.insights.topFocusDay')}</p>
                    <p className="mt-0.5 text-sm font-semibold text-[#0F172A] truncate">
                      {topFocusDay
                        ? `${formatShortWeekdayDate(topFocusDay.date, currentLang)} (${topFocusDay.focusMinutes}m)`
                        : t('weeklyReview.insights.noFocusYet')}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                    <p className="text-xs text-slate-500">{t('weeklyReview.insights.habitConsistency')}</p>
                    <p className="mt-0.5 text-sm font-semibold text-[#0F172A]">
                      {formatNumber(habits.weeklyConsistency, currentLang)}%
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                    <p className="text-xs text-slate-500">{t('weeklyReview.insights.totalFocus')}</p>
                    <p className="mt-0.5 text-sm font-semibold text-[#0F172A]">
                      {t('weeklyReview.focus.minutesValue', { count: focus.totalFocusMinutes })}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                    <p className="text-xs text-slate-500">{t('weeklyReview.insights.flashcardActivity')}</p>
                    <p className="mt-0.5 text-sm font-semibold text-[#0F172A]">
                      {formatNumber(flashcards.totalReviews, currentLang)}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Daily Activity Recharts */}
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-[#6366F1]" />
                    <h2 className="text-sm font-semibold text-[#0F172A]">
                      {t('weeklyReview.charts.title')}
                    </h2>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="h-64 w-full min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                        <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                        <Bar dataKey="focusMinutes" name={t('weeklyReview.charts.focusMinutes')} fill="#6366F1" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="tasksCompleted" name={t('weeklyReview.charts.tasksCompleted')} fill="#10B981" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="habitsCompleted" name={t('weeklyReview.charts.habitsCompleted')} fill="#F59E0B" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="flashcardReviews" name={t('weeklyReview.charts.flashcardReviews')} fill="#8B5CF6" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Monday - Sunday breakdown */}
              <Card>
                <CardHeader>
                  <h2 className="text-sm font-semibold text-[#0F172A]">
                    {t('weeklyReview.daily.title')}
                  </h2>
                </CardHeader>
                <CardContent className="p-0 overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-100">
                      <tr>
                        <th className="px-5 py-3 font-medium">{t('weeklyReview.daily.dayCol')}</th>
                        <th className="px-4 py-3 font-medium">{t('weeklyReview.daily.tasksCol')}</th>
                        <th className="px-4 py-3 font-medium">{t('weeklyReview.daily.habitsCol')}</th>
                        <th className="px-4 py-3 font-medium">{t('weeklyReview.daily.focusCol')}</th>
                        <th className="px-5 py-3 font-medium">{t('weeklyReview.daily.reviewsCol')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {dailyActivity.map((day) => (
                        <tr
                          key={day.date}
                          className={day.isFuture ? 'bg-slate-50/60 text-slate-400' : 'text-[#0F172A]'}
                        >
                          <td className="px-5 py-3 font-medium whitespace-nowrap">
                            <span className="inline-flex items-center gap-2">
                              {formatShortWeekdayDate(day.date, currentLang)}
                              {day.isFuture && (
                                <Badge tone="neutral">{t('weeklyReview.futureBadge')}</Badge>
                              )}
                            </span>
                          </td>
                          <td className="px-4 py-3">{day.isFuture ? '—' : formatNumber(day.tasksCompleted, currentLang)}</td>
                          <td className="px-4 py-3">{day.isFuture ? '—' : formatNumber(day.habitsCompleted, currentLang)}</td>
                          <td className="px-4 py-3">{day.isFuture ? '—' : `${formatNumber(day.focusMinutes, currentLang)}m`}</td>
                          <td className="px-5 py-3">{day.isFuture ? '—' : formatNumber(day.flashcardReviews, currentLang)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </>
          )}
        </>
      )}

      <WeeklyReflectionSection
        key={selectedWeekStart}
        weekStart={selectedWeekStart}
      />
    </div>
  );
}
