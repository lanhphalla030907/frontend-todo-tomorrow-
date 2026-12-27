import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart3 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTranslation } from 'react-i18next';
import { focusKeys, getFocusStats } from '../../api/focus.js';
import { formatNumber } from '../../utils/formatters.js';
import {
  Card,
  CardContent,
  CardHeader,
  EmptyState,
} from '../ui/index.js';

const RANGES = ['daily', 'weekly', 'monthly'];

export function FocusAnalyticsSection() {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.resolvedLanguage || i18n.language;
  const [range, setRange] = useState('weekly');

  const analyticsQuery = useQuery({
    queryKey: focusKeys.stats({ range }),
    queryFn: () => getFocusStats({ range }),
    placeholderData: (prev) => prev,
  });

  const data = analyticsQuery.data ?? {
    totalFocusMinutes: 0,
    completedFocusSessions: 0,
    interruptedFocusSessions: 0,
    averageSessionSeconds: 0,
    completionRate: 0,
    mostProductiveDay: null,
    mostFocusedTask: null,
    byDay: [],
    byTask: [],
  };

  const chartData = (data.byDay ?? []).map((item) => ({
    label: item.date.slice(5), // MM-DD
    focusMinutes: item.focusMinutes,
  }));

  const hasChartData = chartData.some((d) => d.focusMinutes > 0);
  const avgMinutes = Math.round((data.averageSessionSeconds ?? 0) / 60);

  return (
    <Card>
      <CardHeader className="flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-[#6366F1]" />
          <h2 className="text-sm font-semibold text-[#0F172A]">
            {t('focus.analytics.title')}
          </h2>
        </div>

        <div className="grid grid-cols-3 rounded-xl border border-slate-200 bg-slate-50 p-0.5 self-start sm:self-auto">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`rounded-lg px-3 py-1 text-xs font-medium cursor-pointer transition-colors ${
                range === r
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-slate-500 hover:text-[#0F172A]'
              }`}
            >
              {t(`focus.analytics.ranges.${r}`)}
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {analyticsQuery.isError ? (
          <p className="text-sm text-rose-600">{t('focus.analytics.error')}</p>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                <p className="text-xs text-slate-500">
                  {t('focus.analytics.totalTime')}
                </p>
                <p className="mt-0.5 text-lg font-semibold text-[#0F172A]">
                  {t('focus.stats.minutesValue', {
                    count: data.totalFocusMinutes,
                  })}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                <p className="text-xs text-slate-500">
                  {t('focus.analytics.averageDuration')}
                </p>
                <p className="mt-0.5 text-lg font-semibold text-[#0F172A]">
                  {t('focus.stats.minutesValue', { count: avgMinutes })}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                <p className="text-xs text-slate-500">
                  {t('focus.analytics.bestDay')}
                </p>
                <p className="mt-0.5 text-sm font-semibold text-[#0F172A] truncate">
                  {data.mostProductiveDay
                    ? `${data.mostProductiveDay.date} (${data.mostProductiveDay.focusMinutes}m)`
                    : t('common.notSet')}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                <p className="text-xs text-slate-500">
                  {t('focus.analytics.topTask')}
                </p>
                <p className="mt-0.5 text-sm font-semibold text-[#0F172A] truncate">
                  {data.mostFocusedTask
                    ? data.mostFocusedTask.title
                    : t('common.notSet')}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 min-w-0">
                <p className="text-xs font-medium text-slate-500 mb-3">
                  {t('focus.analytics.byDayTitle')}
                </p>
                {analyticsQuery.isLoading ? (
                  <div className="h-56 rounded-xl bg-slate-100 animate-pulse" />
                ) : !hasChartData ? (
                  <EmptyState
                    icon={BarChart3}
                    title={t('focus.analytics.emptyTitle')}
                    description={t('focus.analytics.emptyDescription')}
                  />
                ) : (
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                        <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                        <Tooltip
                          formatter={(value) => [
                            t('focus.stats.minutesValue', { count: Number(value) }),
                            t('focus.analytics.totalTime'),
                          ]}
                        />
                        <Bar dataKey="focusMinutes" fill="#6366F1" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500 mb-3">
                  {t('focus.analytics.byTaskTitle')}
                </p>
                {(data.byTask ?? []).length === 0 ? (
                  <p className="text-xs text-slate-400">
                    {t('focus.analytics.noTaskData')}
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {data.byTask.slice(0, 6).map((task) => (
                      <li
                        key={task.taskId}
                        className="flex items-center justify-between gap-2 text-xs rounded-lg bg-slate-50 px-3 py-2"
                      >
                        <span className="truncate text-[#0F172A] font-medium">
                          {task.title}
                        </span>
                        <span className="shrink-0 text-slate-600 font-semibold">
                          {formatNumber(task.focusMinutes, currentLang)}m
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
