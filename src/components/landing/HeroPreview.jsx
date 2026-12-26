import { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, Clock, ListTodo, Send, TrendingUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatNumber } from '../../utils/formatters.js';

const ACTIVITY_DATA = [
  { day: 'M', created: 45, completed: 38 },
  { day: 'T', created: 62, completed: 52 },
  { day: 'W', created: 38, completed: 35 },
  { day: 'T', created: 78, completed: 68 },
  { day: 'F', created: 65, completed: 60 },
  { day: 'S', created: 42, completed: 40 },
  { day: 'S', created: 56, completed: 48 },
];

function PreviewChartTooltip({ active, payload, label, t, lang }) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-xl bg-white/95 backdrop-blur-sm border border-slate-200/90 shadow-lg shadow-slate-900/10 px-3 py-2 text-[11px] pointer-events-none">
      <p className="font-semibold text-[#0F172A] mb-1">{label}</p>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.dataKey === 'created'
                ? t('landing.preview.created')
                : t('landing.preview.completed')}
            </span>
            <span className="font-semibold tabular-nums text-[#0F172A]">
              {formatNumber(entry.value, lang)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HeroPreview({ compact = false }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage || i18n.language;
  const [range, setRange] = useState('7d');

  const stats = [
    {
      label: t('landing.preview.totalTasks'),
      value: formatNumber(18, lang),
      icon: ListTodo,
      tone: 'text-[#6366F1] bg-[#EEF2FF]',
    },
    {
      label: t('landing.preview.completedTasks'),
      value: formatNumber(12, lang),
      icon: CheckCircle2,
      tone: 'text-emerald-600 bg-emerald-50',
    },
    {
      label: t('landing.preview.upcomingTasks'),
      value: formatNumber(6, lang),
      icon: Clock,
      tone: 'text-amber-600 bg-amber-50',
    },
  ];

  // Donut chart percentages: 67% completed, 25% pending, 8% overdue
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const completedDash = circumference * 0.67;
  const pendingDash = circumference * 0.25;
  const overdueDash = circumference * 0.08;

  const lastPoint = ACTIVITY_DATA[ACTIVITY_DATA.length - 1];

  return (
    <div className="relative">
      {!compact && (
        <div
          className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-[#6366F1]/12 via-indigo-100/40 to-sky-100/30 blur-2xl pointer-events-none"
          aria-hidden="true"
        />
      )}

      <div className="relative rounded-2xl border border-slate-200/90 bg-white shadow-[0_20px_50px_-15px_rgba(15,23,42,0.12)] overflow-hidden">
        {/* Window chrome */}
        <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-[#F8FAFC] border-b border-slate-200/80">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          </div>
          <span className="text-[11px] font-medium text-slate-500 truncate">
            {t('landing.preview.windowTitle')}
          </span>
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#EEF2FF] text-[#4F46E5] border border-[#C7D2FE]/60 shrink-0">
            {t('landing.preview.demoBadge')}
          </span>
        </div>

        {/* Preview content */}
        <div className="p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-[#0F172A]">
                {t('landing.preview.overviewTitle')}
              </p>
              <p className="text-xs text-slate-500">
                {t('landing.preview.overviewSubtitle')}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200/60 shrink-0">
              <TrendingUp className="h-3 w-3" />
              {formatNumber(67, lang)}%
            </span>
          </div>

          {/* Stat cards */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            {stats.map(({ label, value, icon: Icon, tone }) => (
              <div
                key={label}
                className="rounded-xl border border-slate-200/80 bg-[#F8FAFC]/60 p-3 transition-colors hover:bg-white hover:border-slate-300/80"
              >
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <span className="text-[11px] text-slate-500 truncate">{label}</span>
                  <span
                    className={`h-6 w-6 rounded-lg flex items-center justify-center shrink-0 ${tone}`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                </div>
                <p className="text-lg sm:text-xl font-semibold text-[#0F172A] leading-tight tabular-nums">
                  {value}
                </p>
              </div>
            ))}
          </div>

          {/* Charts row */}
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            {/* Real Recharts Activity Area Chart */}
            <div className="sm:col-span-3 rounded-xl border border-slate-200/80 bg-white p-3.5 flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-1">
                <div>
                  <p className="text-xs font-semibold text-[#0F172A]">
                    {t('landing.preview.activityTitle')}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {t('landing.preview.activityRange')}
                  </p>
                </div>

                {/* Mini interactive range pills */}
                <div className="inline-flex items-center rounded-lg bg-[#F8FAFC] border border-slate-200/80 p-0.5 text-[10px]">
                  {['7d', '30d'].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRange(r)}
                      className={`px-2 py-0.5 rounded-md font-medium transition-all cursor-pointer ${
                        range === r
                          ? 'bg-white text-[#4F46E5] shadow-xs'
                          : 'text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      {r === '7d' ? '7d' : '30d'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Legend */}
              <div className="flex items-center gap-3 mb-2 text-[10px] text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#6366F1]" />
                  {t('landing.preview.created')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                  {t('landing.preview.completed')}
                </span>
              </div>

              {/* Chart container */}
              <div className="h-[132px] w-full -ml-1">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={ACTIVITY_DATA}
                    margin={{ top: 6, right: 8, left: -24, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="heroGradCreated" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#6366F1" stopOpacity={0.28} />
                        <stop offset="100%" stopColor="#6366F1" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="heroGradCompleted" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10B981" stopOpacity={0.28} />
                        <stop offset="100%" stopColor="#10B981" stopOpacity={0} />
                      </linearGradient>
                    </defs>

                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#E2E8F0"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="day"
                      tick={{ fontSize: 10, fill: '#94A3B8' }}
                      axisLine={false}
                      tickLine={false}
                      dy={4}
                    />
                    <YAxis
                      domain={[0, 80]}
                      ticks={[0, 40, 80]}
                      tick={{ fontSize: 10, fill: '#94A3B8' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={<PreviewChartTooltip t={t} lang={lang} />}
                      cursor={{ stroke: '#CBD5E1', strokeDasharray: '3 3' }}
                    />

                    {/* Glow + crisp line: Created */}
                    <Area
                      type="monotone"
                      dataKey="created"
                      stroke="#6366F1"
                      strokeWidth={7}
                      strokeOpacity={0.12}
                      fill="none"
                      dot={false}
                      activeDot={false}
                      isAnimationActive={false}
                    />
                    <Area
                      type="monotone"
                      dataKey="created"
                      stroke="#6366F1"
                      strokeWidth={2}
                      strokeLinecap="round"
                      fill="url(#heroGradCreated)"
                      dot={{ r: 2.5, fill: '#6366F1', strokeWidth: 0 }}
                      activeDot={{
                        r: 4,
                        fill: '#6366F1',
                        stroke: '#EEF2FF',
                        strokeWidth: 3,
                      }}
                      isAnimationActive
                      animationDuration={600}
                    />

                    {/* Glow + crisp line: Completed */}
                    <Area
                      type="monotone"
                      dataKey="completed"
                      stroke="#10B981"
                      strokeWidth={7}
                      strokeOpacity={0.12}
                      fill="none"
                      dot={false}
                      activeDot={false}
                      isAnimationActive={false}
                    />
                    <Area
                      type="monotone"
                      dataKey="completed"
                      stroke="#10B981"
                      strokeWidth={2}
                      strokeLinecap="round"
                      fill="url(#heroGradCompleted)"
                      dot={{ r: 2.5, fill: '#10B981', strokeWidth: 0 }}
                      activeDot={{
                        r: 4,
                        fill: '#10B981',
                        stroke: '#ECFDF5',
                        strokeWidth: 3,
                      }}
                      isAnimationActive
                      animationDuration={650}
                    />

                    {/* Subtle live endpoint dot */}
                    <ReferenceDot
                      x={lastPoint.day}
                      y={lastPoint.created}
                      r={3.5}
                      fill="#6366F1"
                      stroke="#fff"
                      strokeWidth={1.5}
                      isFront
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Status donut */}
            <div className="sm:col-span-2 rounded-xl border border-slate-200/80 bg-white p-3.5 flex flex-col">
              <p className="text-xs font-semibold text-[#0F172A] mb-2">
                {t('landing.preview.statusTitle')}
              </p>
              <div className="flex-1 flex items-center justify-center relative">
                <svg
                  viewBox="0 0 84 84"
                  className="h-20 w-20 -rotate-90"
                  aria-hidden="true"
                >
                  <circle
                    cx="42"
                    cy="42"
                    r={radius}
                    fill="none"
                    stroke="#F1F5F9"
                    strokeWidth="9"
                  />
                  <circle
                    cx="42"
                    cy="42"
                    r={radius}
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="9"
                    strokeDasharray={`${completedDash} ${circumference}`}
                    strokeLinecap="round"
                  />
                  <circle
                    cx="42"
                    cy="42"
                    r={radius}
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="9"
                    strokeDasharray={`${pendingDash} ${circumference}`}
                    strokeDashoffset={-completedDash}
                  />
                  <circle
                    cx="42"
                    cy="42"
                    r={radius}
                    fill="none"
                    stroke="#F43F5E"
                    strokeWidth="9"
                    strokeDasharray={`${overdueDash} ${circumference}`}
                    strokeDashoffset={-(completedDash + pendingDash)}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-sm font-bold text-[#0F172A] leading-none">
                    {formatNumber(67, lang)}%
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-1 mt-2 text-[10px] text-slate-600">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    {t('landing.preview.statusCompleted')}
                  </span>
                  <span className="font-medium text-[#0F172A] tabular-nums">
                    {formatNumber(12, lang)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                    {t('landing.preview.statusPending')}
                  </span>
                  <span className="font-medium text-[#0F172A] tabular-nums">
                    {formatNumber(5, lang)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                    {t('landing.preview.statusOverdue')}
                  </span>
                  <span className="font-medium text-[#0F172A] tabular-nums">
                    {formatNumber(1, lang)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Inline Telegram reminder preview */}
          <div className="rounded-xl border border-[#C7D2FE]/70 bg-[#EEF2FF]/60 px-3.5 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-lg bg-[#6366F1] text-white flex items-center justify-center shrink-0">
                <Send className="h-3.5 w-3.5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#0F172A] truncate">
                  {t('landing.preview.telegramToastTitle')}
                </p>
                <p className="text-[11px] text-slate-600 truncate">
                  {t('landing.preview.telegramToastBody')}
                </p>
              </div>
            </div>
            <span className="text-[11px] font-medium text-[#4F46E5] whitespace-nowrap shrink-0">
              {t('landing.preview.telegramToastTime')}
            </span>
          </div>
        </div>
      </div>

      {/* Subtle floating badge on larger screens */}
      {!compact && (
        <div
          className="hidden sm:flex items-center gap-2.5 absolute -bottom-4 -left-4 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-lg shadow-slate-900/8 animate-float-gentle"
          aria-hidden="true"
        >
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
          <span className="text-xs font-medium text-[#0F172A]">
            {t('landing.preview.telegramToastTitle')}
          </span>
        </div>
      )}
    </div>
  );
}