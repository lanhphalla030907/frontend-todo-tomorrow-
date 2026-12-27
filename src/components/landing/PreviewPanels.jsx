import { useState } from 'react';
import {
  Activity,
  Bell,
  CheckCircle2,
  Circle,
  Clock,
  Flame,
  Layers,
  Pin,
  Send,
  Star,
  Timer,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge } from '../ui/index.js';
import { HeroPreview } from './HeroPreview.jsx';
import { PreviewFrame } from './PreviewFrame.jsx';

export function TasksPreview() {
  const { t } = useTranslation();
  const [filter, setFilter] = useState('all');

  const items = [
    { key: 'item1', done: false },
    { key: 'item2', done: false },
    { key: 'item3', done: true },
    { key: 'item4', done: false },
  ];
  const filters = [
    { key: 'all', labelKey: 'filterAll' },
    { key: 'pending', labelKey: 'filterPending' },
    { key: 'completed', labelKey: 'filterCompleted' },
  ];
  const visible = items.filter((item) =>
    filter === 'all'
      ? true
      : filter === 'completed'
        ? item.done
        : !item.done,
  );

  return (
    <PreviewFrame>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t('landing.showcase.tabs.tasks')}>
          {filters.map(({ key, labelKey }) => (
            <button
              key={key}
              type="button"
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                filter === key
                  ? 'bg-[#EEF2FF] text-[#4F46E5]'
                  : 'bg-slate-100/80 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t(`landing.showcase.tasks.${labelKey}`)}
            </button>
          ))}
        </div>
        <span className="text-[11px] text-slate-500 tabular-nums">
          {visible.length} / {items.length}
        </span>
      </div>

      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 overflow-hidden">
        {visible.map(({ key, done }) => (
          <li
            key={key}
            className="px-4 py-3.5 flex items-center justify-between gap-3 bg-white"
          >
            <div className="flex items-center gap-3 min-w-0">
              {done ? (
                <CheckCircle2 className="h-4.5 w-4.5 text-emerald-500 shrink-0" aria-hidden="true" />
              ) : (
                <Circle className="h-4.5 w-4.5 text-slate-300 shrink-0" aria-hidden="true" />
              )}
              <div className="min-w-0">
                <p
                  className={`text-sm font-medium truncate ${
                    done ? 'line-through text-slate-400' : 'text-[#0F172A]'
                  }`}
                >
                  {t(`landing.showcase.tasks.${key}`)}
                </p>
                <p className="text-xs text-slate-500 truncate">
                  {t(`landing.showcase.tasks.${key}Time`)}
                </p>
              </div>
            </div>
            <Badge tone={done ? 'success' : 'neutral'} className="shrink-0">
              {done ? t('common.done') : t('common.pending')}
            </Badge>
          </li>
        ))}
      </ul>
    </PreviewFrame>
  );
}

const CALENDAR_DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
const EVENT_DAYS = new Set([9, 14, 19, 25, 28]);

export function CalendarPreview() {
  const { t } = useTranslation();
  const weekdays = t('calendar.weekdays', { returnObjects: true });

  return (
    <PreviewFrame>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <p className="text-sm font-semibold text-[#0F172A] mb-4">
            {t('landing.showcase.calendar.monthTitle')}
          </p>
          <div className="grid grid-cols-7 gap-1 mb-2">
            {(Array.isArray(weekdays) ? weekdays : ['S', 'M', 'T', 'W', 'T', 'F', 'S']).map(
              (day, i) => (
                <span
                  key={`${day}-${i}`}
                  className="text-center text-[11px] font-medium text-slate-400 py-1 truncate"
                >
                  {String(day).slice(0, 3)}
                </span>
              ),
            )}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            <span className="h-9" />
            <span className="h-9" />
            {CALENDAR_DAYS.map((day) => {
              const isSelected = day === 25;
              const hasEvent = EVENT_DAYS.has(day);
              return (
                <div
                  key={day}
                  className={`h-9 rounded-lg flex flex-col items-center justify-center text-xs font-medium ${
                    isSelected
                      ? 'bg-[#6366F1] text-white'
                      : 'text-slate-700'
                  }`}
                >
                  <span>{day}</span>
                  {hasEvent && (
                    <span
                      className={`h-1 w-1 rounded-full mt-0.5 ${
                        isSelected ? 'bg-white' : 'bg-[#6366F1]'
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#0F172A]">
              {t('landing.showcase.calendar.selectedDate')}
            </p>
            <Badge tone="indigo">{t('landing.showcase.calendar.scheduledLabel')}</Badge>
          </div>
          <div className="space-y-2.5">
            <div className="rounded-xl bg-white border border-slate-200/80 p-3">
              <p className="text-sm font-medium text-[#0F172A]">
                {t('landing.showcase.calendar.event1')}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('landing.showcase.calendar.event1Time')}
              </p>
            </div>
            <div className="rounded-xl bg-white border border-slate-200/80 p-3">
              <p className="text-sm font-medium text-[#0F172A]">
                {t('landing.showcase.calendar.event2')}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('landing.showcase.calendar.event2Time')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </PreviewFrame>
  );
}

export function NotesPreview() {
  const { t } = useTranslation();
  const notes = [
    { key: 'note1', pinned: true },
    { key: 'note2', pinned: true },
    { key: 'note3', pinned: false },
  ];

  return (
    <PreviewFrame>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {notes.map(({ key, pinned }) => (
          <div
            key={key}
            className="rounded-xl border border-slate-200/80 bg-[#F8FAFC]/60 p-4 space-y-2"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-semibold text-[#0F172A]">
                {t(`landing.showcase.notes.${key}Title`)}
              </p>
              {pinned && (
                <Pin className="h-3.5 w-3.5 text-[#6366F1] shrink-0 mt-0.5" aria-hidden="true" />
              )}
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {t(`landing.showcase.notes.${key}Body`)}
            </p>
            {pinned && <Badge tone="indigo">{t('landing.showcase.notes.pinned')}</Badge>}
          </div>
        ))}
      </div>
    </PreviewFrame>
  );
}

export function HabitsPreview() {
  const { t } = useTranslation();
  const weekdays = t('landing.showcase.habits.weekdays', { returnObjects: true });
  const days = Array.isArray(weekdays) ? weekdays : ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const habits = [
    { key: 'h1', done: [true, true, true, true, true, true, false] },
    { key: 'h2', done: [true, false, true, true, false, true, false] },
  ];

  return (
    <PreviewFrame>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Flame className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          <p className="text-sm font-semibold text-[#0F172A]">
            {t('landing.showcase.habits.title')}
          </p>
        </div>
        <span className="text-xs text-slate-500">
          {t('landing.showcase.habits.subtitle')}
        </span>
      </div>

      <div className="space-y-3">
        {habits.map(({ key, done }) => (
          <div
            key={key}
            className="rounded-xl border border-slate-200/80 bg-[#F8FAFC]/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <p className="text-sm font-medium text-[#0F172A]">
                {t(`landing.showcase.habits.${key}Title`)}
              </p>
              <p className="text-xs text-emerald-600 mt-0.5">
                {t(`landing.showcase.habits.${key}Streak`)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {days.map((day, index) => (
                <div key={`${day}-${index}`} className="flex flex-col items-center gap-1">
                  <span className="text-[10px] text-slate-400">{day}</span>
                  <span
                    className={`h-6 w-6 rounded-lg flex items-center justify-center text-[10px] font-medium ${
                      done[index]
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-200/70 text-slate-400'
                    }`}
                    title={
                      done[index]
                        ? t('landing.showcase.habits.completed')
                        : t('landing.showcase.habits.pending')
                    }
                  >
                    {done[index] ? '✓' : '·'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </PreviewFrame>
  );
}

export function FocusPreview() {
  const { t } = useTranslation();

  return (
    <PreviewFrame>
      <div className="grid grid-cols-1 sm:grid-cols-5 gap-4 items-center">
        <div className="sm:col-span-3 rounded-xl border border-slate-200/80 bg-[#F8FAFC]/60 p-6 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EEF2FF] text-[#4F46E5] text-xs font-medium mb-4">
            <Timer className="h-3.5 w-3.5" aria-hidden="true" />
            {t('landing.showcase.focus.mode')}
          </div>
          <p className="text-xs text-slate-500">
            {t('landing.showcase.focus.sessionLabel')}
          </p>
          <p className="mt-1 text-5xl font-semibold tracking-tight text-[#0F172A] tabular-nums">
            {t('landing.showcase.focus.duration')}
          </p>
          <p className="mt-3 text-xs text-slate-500">
            {t('landing.showcase.focus.breakLabel')}
          </p>
        </div>

        <div className="sm:col-span-2 space-y-3">
          <div className="rounded-xl border border-slate-200/80 p-4">
            <p className="text-xs text-slate-500">
              {t('landing.showcase.focus.taskLabel')}
            </p>
            <p className="mt-1 text-sm font-medium text-[#0F172A]">
              {t('landing.showcase.focus.taskName')}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/80 p-4">
            <p className="text-xs text-slate-500">
              {t('landing.showcase.focus.goalLabel')}
            </p>
            <p className="mt-1 text-sm font-semibold text-[#4F46E5]">
              {t('landing.showcase.focus.goalValue')}
            </p>
          </div>
        </div>
      </div>
    </PreviewFrame>
  );
}

export function FlashcardsPreview() {
  const { t } = useTranslation();
  const ratings = ['again', 'hard', 'good', 'easy'];

  return (
    <PreviewFrame>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-[#6366F1]" aria-hidden="true" />
          <p className="text-sm font-semibold text-[#0F172A]">
            {t('landing.showcase.flashcards.title')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="indigo">{t('landing.showcase.flashcards.stateValue')}</Badge>
          <span className="text-xs text-slate-500">
            {t('landing.showcase.flashcards.dueLabel')}:{' '}
            {t('landing.showcase.flashcards.dueCount')}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200/80 bg-[#F8FAFC]/60 p-5">
          <p className="text-xs font-medium text-slate-500">
            {t('landing.showcase.flashcards.frontLabel')}
          </p>
          <p className="mt-2 text-sm font-medium text-[#0F172A] leading-relaxed">
            {t('landing.showcase.flashcards.frontText')}
          </p>
        </div>
        <div className="rounded-xl border border-[#C7D2FE]/70 bg-[#EEF2FF]/40 p-5">
          <p className="text-xs font-medium text-[#4F46E5]">
            {t('landing.showcase.flashcards.backLabel')}
          </p>
          <p className="mt-2 text-sm text-[#0F172A] leading-relaxed">
            {t('landing.showcase.flashcards.backText')}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <span className="text-xs text-slate-500 mr-1">
          {t('landing.showcase.flashcards.ratingsLabel')}:
        </span>
        {ratings.map((key) => (
          <span
            key={key}
            className="px-3 py-1 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600"
          >
            {t(`landing.showcase.flashcards.ratings.${key}`)}
          </span>
        ))}
      </div>
    </PreviewFrame>
  );
}

export function WeeklyReviewPreview() {
  const { t } = useTranslation();
  const metrics = [
    { key: 'tasks', icon: CheckCircle2, tone: 'text-[#6366F1] bg-[#EEF2FF]' },
    { key: 'habits', icon: Flame, tone: 'text-emerald-600 bg-emerald-50' },
    { key: 'focus', icon: Clock, tone: 'text-amber-600 bg-amber-50' },
    { key: 'flashcards', icon: Activity, tone: 'text-sky-600 bg-sky-50' },
  ];

  return (
    <PreviewFrame>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <p className="text-sm font-semibold text-[#0F172A]">
          {t('landing.showcase.weeklyReview.title')}
        </p>
        <span className="text-xs text-slate-500">
          {t('landing.showcase.weeklyReview.subtitle')}
        </span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {metrics.map(({ key, icon: Icon, tone }) => (
          <div
            key={key}
            className="rounded-xl border border-slate-200/80 bg-[#F8FAFC]/60 p-4"
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[11px] text-slate-500 truncate">
                {t(`landing.showcase.weeklyReview.${key}Label`)}
              </span>
              <span className={`h-7 w-7 rounded-lg flex items-center justify-center shrink-0 ${tone}`}>
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </div>
            <p className="text-lg font-semibold text-[#0F172A] tabular-nums">
              {t(`landing.showcase.weeklyReview.${key}Value`)}
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200/80 bg-white p-4 space-y-2">
        <p className="text-xs font-semibold text-[#0F172A]">
          {t('landing.showcase.weeklyReview.highlightsTitle')}
        </p>
        <p className="text-xs text-slate-600">
          • {t('landing.showcase.weeklyReview.highlight1')}
        </p>
        <p className="text-xs text-slate-600">
          • {t('landing.showcase.weeklyReview.highlight2')}
        </p>
      </div>
    </PreviewFrame>
  );
}

export function WeeklyReflectionPreview() {
  const { t } = useTranslation();
  const fields = ['wins', 'challenges', 'lessons', 'improvements'];

  return (
    <PreviewFrame>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <p className="text-sm font-semibold text-[#0F172A]">
          {t('landing.showcase.weeklyReflection.title')}
        </p>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-600">
          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
          {t('landing.showcase.weeklyReflection.ratingLabel')}:{' '}
          {t('landing.showcase.weeklyReflection.ratingValue')}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {fields.map((key) => (
          <div
            key={key}
            className="rounded-xl border border-slate-200/80 bg-[#F8FAFC]/60 p-4"
          >
            <p className="text-xs font-medium text-slate-500">
              {t(`landing.showcase.weeklyReflection.${key}Label`)}
            </p>
            <p className="mt-1.5 text-sm text-[#0F172A] leading-relaxed">
              {t(`landing.showcase.weeklyReflection.${key}Text`)}
            </p>
          </div>
        ))}
      </div>
    </PreviewFrame>
  );
}

export function NotificationsPreview() {
  const { t } = useTranslation();

  return (
    <PreviewFrame>
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-[#6366F1]" aria-hidden="true" />
          <p className="text-sm font-semibold text-[#0F172A]">
            {t('landing.showcase.notifications.prefTitle')}
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <div className="rounded-xl border border-slate-200/80 p-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[#0F172A]">
              {t('landing.showcase.notifications.telegramLabel')}
            </p>
            <p className="text-xs text-slate-500">
              {t('landing.showcase.notifications.telegramDesc')}
            </p>
          </div>
          <Badge tone="indigo" className="shrink-0">
            {t('landing.showcase.notifications.leadTimeValue')}
          </Badge>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <Send className="h-4 w-4 text-[#6366F1] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-medium text-[#0F172A]">
                {t('landing.showcase.notifications.connTitle')}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('landing.showcase.notifications.connDesc')}
              </p>
            </div>
          </div>
          <Badge tone="neutral" className="shrink-0 self-start sm:self-center">
            {t('landing.showcase.notifications.connStatus')}
          </Badge>
        </div>
      </div>
    </PreviewFrame>
  );
}

export function PreviewPanel({ id }) {
  switch (id) {
    case 'dashboard':
      return <HeroPreview compact />;
    case 'tasks':
      return <TasksPreview />;
    case 'calendar':
      return <CalendarPreview />;
    case 'notes':
      return <NotesPreview />;
    case 'habits':
      return <HabitsPreview />;
    case 'focus':
      return <FocusPreview />;
    case 'flashcards':
      return <FlashcardsPreview />;
    case 'weeklyReview':
      return <WeeklyReviewPreview />;
    case 'weeklyReflection':
      return <WeeklyReflectionPreview />;
    case 'notifications':
      return <NotificationsPreview />;
    default:
      return null;
  }
}
