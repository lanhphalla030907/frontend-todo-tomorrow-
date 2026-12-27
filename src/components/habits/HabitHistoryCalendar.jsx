import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  WEEKDAY_VALUES,
  buildCalendarMonthCells,
  formatMonthLabel,
  getPhnomPenhTodayString,
  isHabitScheduledOnDate,
} from '../../utils/habits.js';

export function HabitHistoryCalendar({ habit, completedDates = [] }) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.resolvedLanguage || i18n.language;
  const todayStr = getPhnomPenhTodayString();
  const [initYear, initMonth] = todayStr.split('-').map(Number);

  const [view, setView] = useState({ year: initYear, month: initMonth - 1 });

  const completedSet = useMemo(
    () => new Set(completedDates),
    [completedDates],
  );

  const cells = useMemo(
    () => buildCalendarMonthCells(view.year, view.month),
    [view.year, view.month],
  );

  const shiftMonth = (delta) => {
    setView((prev) => {
      const next = new Date(Date.UTC(prev.year, prev.month + delta, 1));
      return { year: next.getUTCFullYear(), month: next.getUTCMonth() };
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => shiftMonth(-1)}
          aria-label={t('habits.detail.prevMonth')}
          className="h-8 w-8 rounded-lg border border-slate-200 inline-flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <p className="text-sm font-semibold text-[#0F172A]">
          {formatMonthLabel(view.year, view.month, currentLang)}
        </p>
        <button
          type="button"
          onClick={() => shiftMonth(1)}
          aria-label={t('habits.detail.nextMonth')}
          className="h-8 w-8 rounded-lg border border-slate-200 inline-flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1.5 text-center">
        {WEEKDAY_VALUES.map((d) => (
          <div key={d} className="text-[11px] font-medium text-slate-400 py-1">
            {t(`habits.weekdays.short.${d}`)}
          </div>
        ))}

        {cells.map((cell, idx) => {
          if (!cell) {
            return <div key={`empty-${idx}`} />;
          }

          const { day, dateStr } = cell;
          const isCompleted = completedSet.has(dateStr);
          const isFuture = dateStr > todayStr;
          const isScheduled = isHabitScheduledOnDate(habit, dateStr);
          const isToday = dateStr === todayStr;

          let toneClass = 'bg-slate-50 text-slate-400 border-transparent'; // unscheduled
          if (isCompleted) {
            toneClass =
              'bg-emerald-500 text-white border-emerald-600 font-semibold';
          } else if (isFuture) {
            toneClass = 'bg-white text-slate-300 border-slate-100';
          } else if (isScheduled) {
            toneClass =
              'bg-rose-50 text-rose-700 border-rose-200 font-medium';
          }

          return (
            <div
              key={dateStr}
              title={dateStr}
              data-date={dateStr}
              data-status={
                isCompleted
                  ? 'completed'
                  : isFuture
                    ? 'future'
                    : isScheduled
                      ? 'missed'
                      : 'unscheduled'
              }
              className={`h-9 rounded-lg border flex items-center justify-center text-xs ${toneClass} ${
                isToday ? 'ring-2 ring-[#6366F1] ring-offset-1' : ''
              }`}
            >
              {day}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 pt-1">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
          {t('habits.detail.legendCompleted')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-rose-100 border border-rose-200" />
          {t('habits.detail.legendMissed')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-slate-100" />
          {t('habits.detail.legendUnscheduled')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-white border border-slate-200" />
          {t('habits.detail.legendFuture')}
        </span>
      </div>
    </div>
  );
}
