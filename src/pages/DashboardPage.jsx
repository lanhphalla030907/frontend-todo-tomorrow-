import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ListTodo,
  NotebookPen,
  Pin,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { apiClient } from '../api/client.js';
import { formatDateTime, formatNumber } from '../utils/formatters.js';
import { TaskActivityChart } from '../components/analytics/TaskActivityChart.jsx';
import { TaskStatusChart } from '../components/analytics/TaskStatusChart.jsx';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  PageHeader,
} from '../components/ui/index.js';

export function DashboardPage() {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.resolvedLanguage || i18n.language;
  const [analyticsRange, setAnalyticsRange] = useState('7d');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => {
      const response = await apiClient.get('/dashboard');
      return response.data?.data;
    },
  });

  const analyticsQuery = useQuery({
    queryKey: ['dashboard', 'analytics', analyticsRange],
    queryFn: async () => {
      const response = await apiClient.get('/dashboard/analytics', {
        params: { range: analyticsRange },
      });
      return response.data?.data;
    },
    placeholderData: (previousData) => previousData,
  });

  const stats = data?.statistics ?? {
    totalTasks: 0,
    pendingTasks: 0,
    completedTasks: 0,
    overdueTasks: 0,
  };
  const todayTasks = data?.todayTasks ?? [];
  const upcomingTasks = data?.upcomingTasks ?? [];
  const pinnedNotes = data?.pinnedNotes ?? [];
  const progress = data?.dailyProgress ?? {
    completedToday: 0,
    totalToday: 0,
    completionPercentage: 0,
  };

  const statCards = [
    { key: 'total', label: t('dashboard.stats.totalTasks'), value: stats.totalTasks, icon: ListTodo, tone: 'text-[#6366F1] bg-[#EEF2FF]' },
    { key: 'pending', label: t('dashboard.stats.pending'), value: stats.pendingTasks, icon: Clock, tone: 'text-amber-600 bg-amber-50' },
    { key: 'completed', label: t('dashboard.stats.completed'), value: stats.completedTasks, icon: CheckCircle2, tone: 'text-emerald-600 bg-emerald-50' },
    { key: 'overdue', label: t('dashboard.stats.overdue'), value: stats.overdueTasks, icon: AlertCircle, tone: 'text-rose-600 bg-rose-50' },
  ];

  return (
    <div>
      <PageHeader
        title={t('dashboard.title')}
        description={t('dashboard.description')}
        actions={
          <Link to="/tasks">
            <Button size="sm">{t('dashboard.viewTasks')}</Button>
          </Link>
        }
      />

      {isError && (
        <Card className="mb-6 border-rose-200 bg-rose-50/50">
          <CardContent className="py-3.5 text-sm text-rose-700">
            {t('dashboard.loadError')}
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {statCards.map(({ key, label, value, icon: Icon, tone }) => (
          <Card key={key} className="hover:border-slate-300 transition-colors">
            <CardContent className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm text-slate-500">{label}</p>
                <p className="mt-1 text-2xl font-semibold text-[#0F172A]">
                  {isLoading ? t('common.notSet') : formatNumber(value, currentLang)}
                </p>
              </div>
              <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${tone}`}>
                <Icon className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <TaskActivityChart
          data={analyticsQuery.data?.activity ?? []}
          range={analyticsRange}
          onRangeChange={setAnalyticsRange}
          isLoading={analyticsQuery.isLoading}
          isError={analyticsQuery.isError}
        />
        <TaskStatusChart
          distribution={analyticsQuery.data?.statusDistribution}
          totalTasks={analyticsQuery.data?.totalTasks ?? 0}
          isLoading={analyticsQuery.isLoading}
          isError={analyticsQuery.isError}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A]">
                  {t('dashboard.dailyProgress.title')}
                </h2>
                <p className="text-xs text-slate-500">
                  {t('dashboard.dailyProgress.subtitle', {
                    completed: formatNumber(progress.completedToday, currentLang),
                    total: formatNumber(progress.totalToday, currentLang),
                  })}
                </p>
              </div>
              <Badge tone="indigo">
                {formatNumber(progress.completionPercentage, currentLang)}%
              </Badge>
            </CardHeader>
            <CardContent>
              <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#6366F1] transition-all duration-300 ease-out"
                  style={{ width: `${Math.min(100, Math.max(0, progress.completionPercentage))}%` }}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-sm font-semibold text-[#0F172A]">
                {t('dashboard.todayTasks.title')}
              </h2>
              <Link to="/tasks" className="text-xs font-medium text-[#6366F1] hover:text-[#4F46E5] whitespace-nowrap">
                {t('dashboard.todayTasks.manageAll')}
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              {todayTasks.length === 0 ? (
                <EmptyState
                  icon={CheckCircle2}
                  title={t('dashboard.todayTasks.emptyTitle')}
                  description={t('dashboard.todayTasks.emptyDescription')}
                />
              ) : (
                <ul className="divide-y divide-slate-100">
                  {todayTasks.map((task) => (
                    <li key={task.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className={`text-sm font-medium truncate ${task.isDone ? 'line-through text-slate-400' : 'text-[#0F172A]'}`}>
                          {task.title}
                        </p>
                        {task.description && (
                          <p className="text-xs text-slate-500 truncate">{task.description}</p>
                        )}
                      </div>
                      <Badge tone={task.isDone ? 'success' : 'neutral'} className="shrink-0">
                        {task.isDone ? t('common.done') : t('common.pending')}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <h2 className="text-sm font-semibold text-[#0F172A]">
                {t('dashboard.upcomingTasks.title')}
              </h2>
            </CardHeader>
            <CardContent className="p-0">
              {upcomingTasks.length === 0 ? (
                <EmptyState
                  icon={Clock}
                  title={t('dashboard.upcomingTasks.emptyTitle')}
                  description={t('dashboard.upcomingTasks.emptyDescription')}
                />
              ) : (
                <ul className="divide-y divide-slate-100">
                  {upcomingTasks.map((task) => (
                    <li key={task.id} className="px-5 py-3.5">
                      <p className="text-sm font-medium text-[#0F172A] truncate">
                        {task.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {formatDateTime(task.scheduledAt, currentLang)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-sm font-semibold text-[#0F172A]">
                {t('dashboard.pinnedNotes.title')}
              </h2>
              <Link to="/notes" className="text-xs font-medium text-[#6366F1] hover:text-[#4F46E5] whitespace-nowrap">
                {t('dashboard.pinnedNotes.openNotes')}
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              {pinnedNotes.length === 0 ? (
                <EmptyState
                  icon={NotebookPen}
                  title={t('dashboard.pinnedNotes.emptyTitle')}
                  description={t('dashboard.pinnedNotes.emptyDescription')}
                />
              ) : (
                <ul className="divide-y divide-slate-100">
                  {pinnedNotes.map((note) => (
                    <li key={note.id} className="px-5 py-3.5 flex items-start gap-2.5">
                      <Pin className="h-3.5 w-3.5 text-[#6366F1] mt-1 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#0F172A] truncate">
                          {note.title}
                        </p>
                        <p className="text-xs text-slate-500 line-clamp-2">
                          {note.content}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
