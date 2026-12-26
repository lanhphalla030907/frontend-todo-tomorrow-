import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, AlertCircle, ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardHeader, EmptyState } from '../ui/index.js';
import { formatDateKey, formatNumber } from '../../utils/formatters.js';

const RANGES = ['7d', '30d', '90d'];

const SERIES = {
  created: { color: '#6366F1', soft: '#EEF2FF', labelKey: 'created' },
  completed: { color: '#10B981', soft: '#ECFDF5', labelKey: 'completed' },
};

function DeltaBadge({ value, currentLang }) {
  const sign = value > 0 ? 1 : value < 0 ? -1 : 0;
  const Icon = sign > 0 ? ArrowUpRight : sign < 0 ? ArrowDownRight : Minus;
  const tone =
    sign > 0
      ? 'text-emerald-700 bg-emerald-50 border-emerald-200/70'
      : sign < 0
      ? 'text-rose-700 bg-rose-50 border-rose-200/70'
      : 'text-slate-600 bg-slate-50 border-slate-200/70';

  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold ${tone}`}
    >
      <Icon className="h-3 w-3" />
      {sign === 0 ? '0%' : `${formatNumber(Math.abs(value), currentLang)}%`}
    </span>
  );
}

function StatPill({ label, value, delta, color, currentLang }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white/70 px-3 py-2 backdrop-blur-sm">
      <span
        className="h-8 w-1.5 rounded-full shrink-0"
        style={{ backgroundColor: color }}
        aria-hidden="true"
      />
      <div className="min-w-0">
        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500 truncate">
          {label}
        </p>
        <div className="flex items-center gap-1.5">
          <span className="text-base font-semibold text-[#0F172A] leading-none">
            {formatNumber(value, currentLang)}
          </span>
          {typeof delta === 'number' && <DeltaBadge value={delta} currentLang={currentLang} />}
        </div>
      </div>
    </div>
  );
}

function ActivityTooltip({ active, payload, label, currentLang, t, hidden }) {
  if (!active || !payload || payload.length === 0) return null;

  const visible = payload.filter((entry) => !hidden[entry.dataKey]);
  if (visible.length === 0) return null;

  return (
    <div className="relative rounded-xl bg-white/95 backdrop-blur-sm border border-slate-200/90 shadow-xl shadow-slate-900/10 px-4 py-3 text-xs">
      <p className="font-semibold text-[#0F172A] mb-2">
        {formatDateKey(label, currentLang, {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
        })}
      </p>
      <div className="space-y-1.5">
        {visible.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-6">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span
                className="h-2 w-2 rounded-full shrink-0 ring-2 ring-white"
                style={{ backgroundColor: entry.color }}
              />
              {t(`dashboard.analytics.activity.series.${SERIES[entry.dataKey].labelKey}`)}
            </span>
            <span className="font-semibold tabular-nums text-[#0F172A]">
              {formatNumber(entry.value, currentLang)}
            </span>
          </div>
        ))}
      </div>
      <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 h-2 w-2 rotate-45 bg-white border-r border-b border-slate-200/90" />
    </div>
  );
}

export function TaskActivityChart({
  data = [],
  range,
  onRangeChange,
  isLoading,
  isError,
}) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.resolvedLanguage || i18n.language;

  const [hidden, setHidden] = useState({ created: false, completed: false });

  const hasActivity = data.some((point) => point.created > 0 || point.completed > 0);

  const stats = useMemo(() => {
    const totals = data.reduce(
      (acc, p) => ({
        created: acc.created + (p.created || 0),
        completed: acc.completed + (p.completed || 0),
      }),
      { created: 0, completed: 0 }
    );

    const half = Math.max(1, Math.floor(data.length / 2));
    const prev = data.slice(0, half);
    const curr = data.slice(half);
    const sum = (arr, k) => arr.reduce((a, p) => a + (p[k] || 0), 0);
    const delta = (k) => {
      const a = sum(prev, k);
      const b = sum(curr, k);
      if (a === 0) return b === 0 ? 0 : 100;
      return Math.round(((b - a) / a) * 100);
    };

    const rawMax = Math.max(1, ...data.map((p) => Math.max(p.created || 0, p.completed || 0)));
    const maxY = rawMax === 1 ? 2 : Math.ceil(rawMax * 1.15);

    return { totals, deltaCreated: delta('created'), deltaCompleted: delta('completed'), maxY };
  }, [data]);

  const toggle = (key) => setHidden((h) => ({ ...h, [key]: !h[key] }));

  return (
    <Card className="lg:col-span-2 overflow-hidden">
      <CardHeader className="flex-col sm:flex-row sm:items-start items-start gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#4F46E5]">
              <Activity className="h-4 w-4" />
            </span>
            <h2 className="text-sm font-semibold text-[#0F172A]">
              {t('dashboard.analytics.activity.title')}
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {t('dashboard.analytics.activity.description')}
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 rounded-xl bg-[#F8FAFC] border border-slate-200/80 p-1 shrink-0"
          role="group"
          aria-label={t('dashboard.analytics.activity.rangeAriaLabel')}
        >
          {RANGES.map((value) => {
            const isActive = range === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => onRangeChange(value)}
                aria-pressed={isActive}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all duration-150 cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-white text-[#4F46E5] shadow-xs border border-slate-200/80'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                {t(`dashboard.analytics.activity.ranges.${value}`)}
              </button>
            );
          })}
        </div>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="h-[300px] flex items-center justify-center">
            <div
              className="w-full h-full rounded-xl bg-slate-100/80 animate-pulse"
              aria-label={t('dashboard.analytics.activity.loading')}
            />
          </div>
        ) : isError ? (
          <div className="h-[300px] flex flex-col items-center justify-center text-center gap-2 text-rose-700 px-4">
            <AlertCircle className="h-5 w-5" />
            <p className="text-sm">{t('dashboard.analytics.activity.error')}</p>
          </div>
        ) : !hasActivity ? (
          <div className="min-h-[300px] flex items-center justify-center">
            <EmptyState
              icon={Activity}
              title={t('dashboard.analytics.activity.emptyTitle')}
              description={t('dashboard.analytics.activity.emptyDescription')}
            />
          </div>
        ) : (
          <div>
            {/* Stat strip */}
            <div className="flex flex-wrap gap-2 mb-4">
              <StatPill
                label={t('dashboard.analytics.activity.series.created')}
                value={stats.totals.created}
                delta={stats.deltaCreated}
                color={SERIES.created.color}
                currentLang={currentLang}
              />
              <StatPill
                label={t('dashboard.analytics.activity.series.completed')}
                value={stats.totals.completed}
                delta={stats.deltaCompleted}
                color={SERIES.completed.color}
                currentLang={currentLang}
              />
            </div>

            {/* Interactive legend */}
            <div className="flex flex-wrap items-center gap-2 mb-3 text-xs">
              {Object.entries(SERIES).map(([key, s]) => {
                const isHidden = hidden[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggle(key)}
                    aria-pressed={!isHidden}
                    className={`group inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 transition-all duration-150 cursor-pointer ${
                      isHidden
                        ? 'border-slate-200 bg-transparent text-slate-400'
                        : 'border-slate-200 bg-white text-slate-700 shadow-xs'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full transition-opacity"
                      style={{
                        backgroundColor: s.color,
                        opacity: isHidden ? 0.3 : 1,
                      }}
                    />
                    {t(`dashboard.analytics.activity.series.${s.labelKey}`)}
                  </button>
                );
              })}
            </div>

            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={data}
                  margin={{ top: 8, right: 12, left: -16, bottom: 4 }}
                >
                  <defs>
                    <linearGradient id="gradCreated" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={SERIES.created.color} stopOpacity={0.28} />
                      <stop offset="100%" stopColor={SERIES.created.color} stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gradCompleted" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={SERIES.completed.color} stopOpacity={0.28} />
                      <stop offset="100%" stopColor={SERIES.completed.color} stopOpacity={0} />
                    </linearGradient>
                  </defs>

                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="date"
                    interval="preserveStartEnd"
                    minTickGap={28}
                    tickMargin={10}
                    tickFormatter={(dateStr) =>
                      formatDateKey(dateStr, currentLang, {
                        month: 'short',
                        day: 'numeric',
                      })
                    }
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                    dy={6}
                  />
                  <YAxis
                    allowDecimals={false}
                    domain={[0, stats.maxY]}
                    ticks={stats.maxY === 2 ? [0, 1, 2] : undefined}
                    tickFormatter={(val) => formatNumber(val, currentLang)}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    content={
                      <ActivityTooltip currentLang={currentLang} t={t} hidden={hidden} />
                    }
                    cursor={{ stroke: '#CBD5E1', strokeDasharray: '4 4' }}
                  />

                  <Area
                    type="monotone"
                    dataKey="created"
                    hide={hidden.created}
                    stroke={SERIES.created.color}
                    strokeWidth={2.25}
                    fill="url(#gradCreated)"
                    dot={(props) =>
                      props.payload.created > 0 ? (
                        <circle
                          key={props.key}
                          cx={props.cx}
                          cy={props.cy}
                          r={3}
                          fill={SERIES.created.color}
                        />
                      ) : null
                    }
                    activeDot={{ r: 5, fill: SERIES.created.color, stroke: '#EEF2FF', strokeWidth: 4 }}
                    isAnimationActive
                    animationDuration={500}
                  />
                  <Area
                    type="monotone"
                    dataKey="completed"
                    hide={hidden.completed}
                    stroke={SERIES.completed.color}
                    strokeWidth={2.25}
                    fill="url(#gradCompleted)"
                    dot={(props) =>
                      props.payload.completed > 0 ? (
                        <circle
                          key={props.key}
                          cx={props.cx}
                          cy={props.cy}
                          r={3}
                          fill={SERIES.completed.color}
                        />
                      ) : null
                    }
                    activeDot={{ r: 5, fill: SERIES.completed.color, stroke: '#ECFDF5', strokeWidth: 4 }}
                    isAnimationActive
                    animationDuration={500}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}