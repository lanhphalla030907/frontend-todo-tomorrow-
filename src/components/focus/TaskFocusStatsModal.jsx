import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Play, Timer, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { focusKeys, getTaskFocusStats } from '../../api/focus.js';
import { formatDateTime, formatNumber } from '../../utils/formatters.js';
import { Button } from '../ui/index.js';

export function TaskFocusStatsModal({ task, onClose }) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.resolvedLanguage || i18n.language;

  const statsQuery = useQuery({
    queryKey: focusKeys.taskStats(task?.id),
    queryFn: () => getTaskFocusStats(task.id),
    enabled: Boolean(task?.id),
  });

  if (!task) return null;

  const stats = statsQuery.data ?? {
    totalSessions: 0,
    totalFocusMinutes: 0,
    averageSessionSeconds: 0,
    lastSessionAt: null,
    recentSessions: [],
  };
  const avgMinutes = Math.round((stats.averageSessionSeconds ?? 0) / 60);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-focus-stats-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-[1px]"
        aria-label={t('common.close')}
        onClick={onClose}
      />
      <div className="relative w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="task-focus-stats-title"
              className="text-base font-semibold text-[#0F172A] truncate"
            >
              {task.title}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {t('focus.taskStats.subtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {statsQuery.isLoading ? (
          <div className="space-y-2.5">
            <div className="h-16 rounded-xl bg-slate-100 animate-pulse" />
            <div className="h-20 rounded-xl bg-slate-100 animate-pulse" />
          </div>
        ) : statsQuery.isError ? (
          <p className="text-sm text-rose-600">{t('focus.taskStats.error')}</p>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                <p className="text-lg font-semibold text-[#0F172A]">
                  {formatNumber(stats.totalSessions, currentLang)}
                </p>
                <p className="text-[11px] text-slate-500">
                  {t('focus.taskStats.sessions')}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                <p className="text-lg font-semibold text-[#0F172A]">
                  {formatNumber(stats.totalFocusMinutes, currentLang)}m
                </p>
                <p className="text-[11px] text-slate-500">
                  {t('focus.taskStats.totalTime')}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                <p className="text-lg font-semibold text-[#0F172A]">
                  {formatNumber(avgMinutes, currentLang)}m
                </p>
                <p className="text-[11px] text-slate-500">
                  {t('focus.taskStats.average')}
                </p>
              </div>
            </div>

            {stats.lastSessionAt && (
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <Timer className="h-3.5 w-3.5 text-[#6366F1]" />
                {t('focus.taskStats.lastSession', {
                  date: formatDateTime(stats.lastSessionAt, currentLang),
                })}
              </p>
            )}

            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-600">
                {t('focus.taskStats.recentTitle')}
              </p>
              {stats.recentSessions.length === 0 ? (
                <p className="text-xs text-slate-400">
                  {t('focus.taskStats.empty')}
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 rounded-xl border border-slate-100">
                  {stats.recentSessions.slice(0, 5).map((s) => (
                    <li
                      key={s.id}
                      className="px-3 py-2 flex items-center justify-between text-xs"
                    >
                      <span className="text-slate-600">
                        {formatDateTime(s.startedAt, currentLang)}
                      </span>
                      <span className="font-semibold text-[#0F172A]">
                        {Math.round((s.actualDurationSeconds ?? 0) / 60)}m
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
          <Button variant="secondary" size="sm" onClick={onClose}>
            {t('common.close')}
          </Button>
          <Link to={`/focus?taskId=${encodeURIComponent(task.id)}`}>
            <Button size="sm">
              <Play className="h-3.5 w-3.5" />
              {t('focus.taskStats.startFocus')}
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
