import { Info } from 'lucide-react';
import { Card, CardContent } from '../ui/index.js';
import { formatNumber } from '../../utils/formatters.js';

export function AdminKpiCard({
  label,
  tooltip,
  value,
  icon: Icon,
  accent = '#6366F1',
  soft = '#EEF2FF',
  isLoading,
  isError,
  currentLang,
}) {
  return (
    <Card className="transition-shadow duration-150 hover:shadow-md hover:shadow-slate-900/5">
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: soft, color: accent }}
            aria-hidden="true"
          >
            <Icon className="h-[18px] w-[18px]" />
          </span>
          {tooltip && (
            <span
              title={tooltip}
              aria-label={tooltip}
              className="inline-flex items-center gap-1 rounded-full text-slate-400 hover:text-slate-600 cursor-help"
            >
              <Info className="h-3.5 w-3.5" />
            </span>
          )}
        </div>

        <p className="mt-3 text-xs font-medium text-slate-500 truncate" title={label}>
          {label}
        </p>

        {isLoading ? (
          <div
            className="mt-1.5 h-8 w-20 rounded-lg bg-slate-100 animate-pulse"
            aria-label={label}
          />
        ) : isError ? (
          <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-400">
            —
          </p>
        ) : (
          <p className="mt-1 text-2xl font-semibold tracking-tight text-[#0F172A] tabular-nums">
            {formatNumber(value ?? 0, currentLang)}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
