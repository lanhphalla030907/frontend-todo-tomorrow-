import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { AlertCircle, PieChart as PieChartIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardHeader, EmptyState } from '../ui/index.js';
import { formatNumber } from '../../utils/formatters.js';

const STATUS_META = [
  { key: 'completed', color: '#10B981', dotClass: 'bg-emerald-500' },
  { key: 'pending', color: '#F59E0B', dotClass: 'bg-amber-500' },
  { key: 'overdue', color: '#F43F5E', dotClass: 'bg-rose-500' },
];

function StatusTooltip({ active, payload, currentLang, totalTasks }) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  const pct = totalTasks > 0 ? Math.round((item.value / totalTasks) * 100) : 0;

  return (
    <div className="rounded-xl bg-white border border-slate-200/90 shadow-lg shadow-slate-900/10 px-3 py-2 text-xs">
      <div className="flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 rounded-full shrink-0"
          style={{ backgroundColor: item.color }}
        />
        <span className="font-medium text-[#0F172A]">{item.name}</span>
      </div>
      <p className="mt-1 text-slate-600">
        {formatNumber(item.value, currentLang)} ({formatNumber(pct, currentLang)}%)
      </p>
    </div>
  );
}

export function TaskStatusChart({
  distribution = { completed: 0, pending: 0, overdue: 0 },
  totalTasks = 0,
  isLoading,
  isError,
}) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.resolvedLanguage || i18n.language;

  const items = STATUS_META.map((meta) => {
    const value = Number(distribution?.[meta.key] ?? 0);
    const percentage = totalTasks > 0 ? Math.round((value / totalTasks) * 100) : 0;
    return {
      key: meta.key,
      name: t(`dashboard.analytics.status.labels.${meta.key}`),
      value,
      percentage,
      color: meta.color,
      dotClass: meta.dotClass,
    };
  });

  const chartData = items.filter((item) => item.value > 0);

  return (
    <Card className="flex flex-col">
      <CardHeader className="flex-col items-start gap-0.5">
        <h2 className="text-sm font-semibold text-[#0F172A]">
          {t('dashboard.analytics.status.title')}
        </h2>
        <p className="text-xs text-slate-500">
          {t('dashboard.analytics.status.description')}
        </p>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col justify-between gap-4">
        {isLoading ? (
          <div className="h-[260px] flex items-center justify-center">
            <div className="h-40 w-40 rounded-full border-[18px] border-slate-100 animate-pulse" aria-label={t('dashboard.analytics.status.loading')} />
          </div>
        ) : isError ? (
          <div className="h-[260px] flex flex-col items-center justify-center text-center gap-2 text-rose-700 px-4">
            <AlertCircle className="h-5 w-5" />
            <p className="text-sm">{t('dashboard.analytics.status.error')}</p>
          </div>
        ) : totalTasks === 0 ? (
          <div className="min-h-[260px] flex items-center justify-center">
            <EmptyState
              icon={PieChartIcon}
              title={t('dashboard.analytics.status.emptyTitle')}
              description={t('dashboard.analytics.status.emptyDescription')}
            />
          </div>
        ) : (
          <>
            <div className="relative h-[196px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={82}
                    paddingAngle={chartData.length > 1 ? 3 : 0}
                    strokeWidth={0}
                    isAnimationActive
                    animationDuration={450}
                  >
                    {chartData.map((entry) => (
                      <Cell key={entry.key} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    content={
                      <StatusTooltip
                        currentLang={currentLang}
                        totalTasks={totalTasks}
                      />
                    }
                  />
                </PieChart>
              </ResponsiveContainer>

              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-semibold tracking-tight text-[#0F172A]">
                  {formatNumber(totalTasks, currentLang)}
                </span>
                <span className="text-[11px] font-medium text-slate-500 mt-0.5 px-2">
                  {t('dashboard.analytics.status.totalLabel')}
                </span>
              </div>
            </div>

            <ul className="space-y-2.5 pt-2 border-t border-slate-100">
              {items.map((item) => (
                <li
                  key={item.key}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${item.dotClass}`} />
                    <span className="text-slate-600 truncate">{item.name}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-semibold text-[#0F172A]">
                      {formatNumber(item.value, currentLang)}
                    </span>
                    <span className="text-xs text-slate-500 min-w-[38px] text-right">
                      {formatNumber(item.percentage, currentLang)}%
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  );
}
