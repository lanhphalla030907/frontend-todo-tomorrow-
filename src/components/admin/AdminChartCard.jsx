import { useId, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  formatDateKey,
  formatMonthKey,
  formatNumber,
} from '../../utils/formatters.js';
import { Card, CardContent, CardHeader, EmptyState } from '../ui/index.js';

const RANGES = ['7d', '30d', '90d'];

function formatBucket(bucketKey, value, language) {
  if (bucketKey === 'month') return formatMonthKey(value, language);
  return formatDateKey(value, language, { month: 'short', day: 'numeric' });
}

function ChartTooltip({ active, payload, label, bucketKey, series, hidden, currentLang, t }) {
  if (!active || !payload || payload.length === 0) return null;

  const visible = payload.filter((entry) => !hidden[entry.dataKey]);
  if (visible.length === 0) return null;

  const bucketLabel = t(`admin.charts.bucket.${bucketKey}`);

  return (
    <div className="relative rounded-xl bg-white/95 backdrop-blur-sm border border-slate-200/90 shadow-xl shadow-slate-900/10 px-4 py-3 text-xs">
      <p className="font-semibold text-[#0F172A] mb-2">
        {bucketLabel}: {formatBucket(bucketKey, label, currentLang)}
      </p>
      <div className="space-y-1.5">
        {visible.map((entry) => {
          const meta = series.find((s) => s.key === entry.dataKey);
          return (
            <div key={entry.dataKey} className="flex items-center justify-between gap-6">
              <span className="flex items-center gap-1.5 text-slate-600">
                <span
                  className="h-2 w-2 rounded-full shrink-0 ring-2 ring-white"
                  style={{ backgroundColor: entry.color || meta?.color }}
                />
                {t(meta?.labelKey ?? '')}
              </span>
              <span className="font-semibold tabular-nums text-[#0F172A]">
                {formatNumber(entry.value, currentLang)}
              </span>
            </div>
          );
        })}
      </div>
      <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 h-2 w-2 rotate-45 bg-white border-r border-b border-slate-200/90" />
    </div>
  );
}

/**
 * Reusable analytics chart card with range switcher, optional granularity
 * switcher, interactive legend, tooltips, and loading/empty/error states.
 */
export function AdminChartCard({
  title,
  description,
  icon: Icon,
  data = [],
  bucketKey = 'date',
  series = [],
  views,
  range,
  onRangeChange,
  isLoading,
  isError,
  emptyTitle,
  emptyDescription,
  totalLabel,
  totalValue,
}) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.resolvedLanguage || i18n.language;
  const uid = useId().replace(/:/g, '');

  const [granularity, setGranularity] = useState('daily');
  const [hidden, setHidden] = useState({});

  const activeView = views ? views[granularity] : { data, bucketKey, series };
  const activeData = activeView.data ?? [];
  const activeBucketKey = activeView.bucketKey ?? bucketKey;
  const activeSeries = activeView.series ?? series;

  const hasData = activeData.some((point) =>
    activeSeries.some((s) => Number(point[s.key]) > 0),
  );

  const maxY = useMemo(() => {
    const rawMax = Math.max(
      1,
      ...activeData.flatMap((point) =>
        activeSeries.map((s) => Number(point[s.key]) || 0),
      ),
    );
    return rawMax === 1 ? 2 : Math.ceil(rawMax * 1.15);
  }, [activeData, activeSeries]);

  const toggle = (key) => setHidden((prev) => ({ ...prev, [key]: !prev[key] }));

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex-col sm:flex-row sm:items-start items-start gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {Icon && (
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#4F46E5]">
                <Icon className="h-4 w-4" />
              </span>
            )}
            <h2 className="text-sm font-semibold text-[#0F172A]">{title}</h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">{description}</p>
        </div>

        {onRangeChange && (
          <div
            className="inline-flex items-center gap-1 rounded-xl bg-[#F8FAFC] border border-slate-200/80 p-1 shrink-0"
            role="group"
            aria-label={`${t('admin.rangeAriaLabel')}: ${title}`}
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
                  {t(`admin.ranges.${value}`)}
                </button>
              );
            })}
          </div>
        )}
      </CardHeader>

      <CardContent>
        {views && (
          <div
            className="inline-flex items-center gap-1 rounded-xl bg-[#F8FAFC] border border-slate-200/80 p-1 mb-3"
            role="group"
            aria-label={title}
          >
            {Object.keys(views).map((key) => {
              const isActive = granularity === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setGranularity(key)}
                  aria-pressed={isActive}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all duration-150 cursor-pointer ${
                    isActive
                      ? 'bg-white text-[#4F46E5] shadow-xs border border-slate-200/80'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  {t(`admin.charts.userActivity.granularity.${key}`)}
                </button>
              );
            })}
          </div>
        )}

        {isLoading ? (
          <div
            className="h-[240px] flex items-center justify-center"
            aria-label={t('admin.charts.loading')}
          >
            <div className="w-full h-full rounded-xl bg-slate-100/80 animate-pulse" />
          </div>
        ) : isError ? (
          <div className="h-[240px] flex flex-col items-center justify-center text-center gap-2 text-rose-700 px-4">
            <AlertCircle className="h-5 w-5" />
            <p className="text-sm">{t('admin.charts.error')}</p>
          </div>
        ) : !hasData ? (
          <div className="min-h-[240px] flex items-center justify-center">
            <EmptyState
              icon={Icon}
              title={emptyTitle}
              description={emptyDescription}
            />
          </div>
        ) : (
          <div>
            {totalLabel && (
              <div className="flex items-center justify-between gap-2 mb-3 text-xs">
                <span className="text-slate-500">{totalLabel}</span>
                <span className="font-semibold tabular-nums text-[#0F172A]">
                  {formatNumber(totalValue ?? 0, currentLang)}
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 mb-3 text-xs">
              {activeSeries.map((s) => {
                const isHidden = Boolean(hidden[s.key]);
                return (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => toggle(s.key)}
                    aria-pressed={!isHidden}
                    className={`group inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 transition-all duration-150 cursor-pointer ${
                      isHidden
                        ? 'border-slate-200 bg-transparent text-slate-400'
                        : 'border-slate-200 bg-white text-slate-700 shadow-xs'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full transition-opacity"
                      style={{ backgroundColor: s.color, opacity: isHidden ? 0.3 : 1 }}
                    />
                    {t(s.labelKey)}
                  </button>
                );
              })}
            </div>

            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={activeData}
                  margin={{ top: 8, right: 12, left: -16, bottom: 4 }}
                >
                  <defs>
                    {activeSeries.map((s) => (
                      <linearGradient
                        key={s.key}
                        id={`adminGrad-${uid}-${s.key}`}
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop offset="0%" stopColor={s.color} stopOpacity={0.26} />
                        <stop offset="100%" stopColor={s.color} stopOpacity={0} />
                      </linearGradient>
                    ))}
                  </defs>

                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey={activeBucketKey}
                    interval="preserveStartEnd"
                    minTickGap={28}
                    tickMargin={10}
                    tickFormatter={(value) =>
                      formatBucket(activeBucketKey, value, currentLang)
                    }
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                    dy={6}
                  />
                  <YAxis
                    allowDecimals={false}
                    domain={[0, maxY]}
                    ticks={maxY === 2 ? [0, 1, 2] : undefined}
                    tickFormatter={(value) => formatNumber(value, currentLang)}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    content={
                      <ChartTooltip
                        bucketKey={activeBucketKey}
                        series={activeSeries}
                        hidden={hidden}
                        currentLang={currentLang}
                        t={t}
                      />
                    }
                    cursor={{ stroke: '#CBD5E1', strokeDasharray: '4 4' }}
                  />

                  {activeSeries.map((s) => (
                    <Area
                      key={s.key}
                      type="monotone"
                      dataKey={s.key}
                      hide={Boolean(hidden[s.key])}
                      stroke={s.color}
                      strokeWidth={2.25}
                      fill={`url(#adminGrad-${uid}-${s.key})`}
                      dot={(props) =>
                        Number(props.payload[s.key]) > 0 ? (
                          <circle
                            key={props.key}
                            cx={props.cx}
                            cy={props.cy}
                            r={3}
                            fill={s.color}
                          />
                        ) : null
                      }
                      activeDot={{
                        r: 5,
                        fill: s.color,
                        stroke: '#FFFFFF',
                        strokeWidth: 3,
                      }}
                      isAnimationActive
                      animationDuration={500}
                    />
                  ))}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
