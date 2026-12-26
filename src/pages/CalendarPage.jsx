import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiClient } from '../api/client.js';
import {
  formatDateKey,
  formatMonthYear,
  formatNumber,
  formatTime,
} from '../utils/formatters.js';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  PageHeader,
} from '../components/ui/index.js';

function padTwo(value) {
  return String(value).padStart(2, '0');
}

export function CalendarPage() {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.resolvedLanguage || i18n.language;
  const now = new Date();
  const [cursor, setCursor] = useState({
    year: now.getFullYear(),
    month: now.getMonth() + 1,
  });
  const [selectedDate, setSelectedDate] = useState(
    `${now.getFullYear()}-${padTwo(now.getMonth() + 1)}-${padTwo(now.getDate())}`,
  );

  const monthQuery = useQuery({
    queryKey: ['calendar', 'month', cursor.year, cursor.month],
    queryFn: async () => {
      const response = await apiClient.get('/calendar/month', {
        params: cursor,
      });
      return response.data?.data;
    },
  });

  const dayQuery = useQuery({
    queryKey: ['calendar', 'day', selectedDate],
    queryFn: async () => {
      const response = await apiClient.get('/calendar/day', {
        params: { date: selectedDate },
      });
      return response.data?.data ?? [];
    },
    enabled: Boolean(selectedDate),
  });

  const monthLabel = formatMonthYear(cursor.year, cursor.month, currentLang);
  const weekdays = t('calendar.weekdays', { returnObjects: true });
  const weekdayList = Array.isArray(weekdays) ? weekdays : [];

  const firstWeekday = new Date(cursor.year, cursor.month - 1, 1).getDay();
  const days = monthQuery.data?.days ?? [];
  const dayTasks = dayQuery.data ?? [];

  function shiftMonth(delta) {
    const next = new Date(cursor.year, cursor.month - 1 + delta, 1);
    setCursor({ year: next.getFullYear(), month: next.getMonth() + 1 });
  }

  return (
    <div>
      <PageHeader
        title={t('calendar.title')}
        description={t('calendar.description')}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="icon"
              onClick={() => shiftMonth(-1)}
              aria-label={t('calendar.previousMonth')}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm font-medium text-[#0F172A] min-w-[160px] text-center">
              {monthLabel}
            </span>
            <Button
              variant="secondary"
              size="icon"
              onClick={() => shiftMonth(1)}
              aria-label={t('calendar.nextMonth')}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Card className="xl:col-span-2">
          <CardContent className="p-3 sm:p-5">
            <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2">
              {weekdayList.map((day, index) => (
                <div
                  key={index}
                  className="text-center text-[11px] sm:text-xs font-medium text-slate-500 py-1 truncate"
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1 sm:gap-2">
              {Array.from({ length: firstWeekday }).map((_, index) => (
                <div key={`empty-${index}`} className="h-16 sm:h-20" />
              ))}

              {days.map((entry) => {
                const isSelected = entry.date === selectedDate;
                const dayNumber = Number(entry.date.split('-')[2]);

                return (
                  <button
                    key={entry.date}
                    type="button"
                    onClick={() => setSelectedDate(entry.date)}
                    className={`h-16 sm:h-20 rounded-xl border p-1.5 sm:p-2 text-left flex flex-col justify-between transition-all duration-150 cursor-pointer overflow-hidden ${
                      isSelected
                        ? 'bg-[#EEF2FF] border-[#6366F1] text-[#0F172A]'
                        : 'bg-white border-slate-200/80 hover:border-slate-300 text-[#0F172A]'
                    }`}
                  >
                    <span className={`text-xs font-medium ${isSelected ? 'text-[#4F46E5]' : 'text-slate-700'}`}>
                      {formatNumber(dayNumber, currentLang)}
                    </span>
                    {entry.totalTasks > 0 && (
                      <span className="inline-flex self-start max-w-full truncate px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-[#EEF2FF] text-[#4F46E5]">
                        {t('calendar.taskCount', {
                          count: entry.totalTasks,
                        })}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-sm font-semibold text-[#0F172A]">
              {formatDateKey(selectedDate, currentLang)}
            </h2>
            <Badge tone="neutral" className="shrink-0">
              {t('calendar.scheduledCount', {
                count: formatNumber(dayTasks.length, currentLang),
              })}
            </Badge>
          </CardHeader>
          <CardContent className="p-0">
            {dayTasks.length === 0 ? (
              <EmptyState
                icon={CalendarIcon}
                title={t('calendar.emptyTitle')}
                description={t('calendar.emptyDescription')}
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {dayTasks.map((task) => (
                  <li key={task.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#0F172A] truncate">
                        {task.title}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatTime(task.scheduledAt, currentLang)}
                      </p>
                    </div>
                    <Badge tone={task.isDone ? 'success' : 'neutral'} className="shrink-0">
                      {task.isDone ? t('calendar.status.done') : t('calendar.status.pending')}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
