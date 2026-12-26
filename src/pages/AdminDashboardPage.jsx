import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  AlertCircle,
  CalendarDays,
  Globe,
  HeartHandshake,
  Info,
  ListTodo,
  UserPlus,
  Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiClient } from '../api/client.js';
import {
  APP_TIMEZONE,
  formatDateTime,
} from '../utils/formatters.js';
import { AdminChartCard } from '../components/admin/AdminChartCard.jsx';
import { AdminKpiCard } from '../components/admin/AdminKpiCard.jsx';
import { Card, CardContent, PageHeader } from '../components/ui/index.js';

const SERIES_GROWTH = [
  {
    key: 'newUsers',
    labelKey: 'admin.charts.userGrowth.series.newUsers',
    color: '#6366F1',
  },
];

const SERIES_ACTIVITY = {
  daily: [
    {
      key: 'activeUsers',
      labelKey: 'admin.charts.userActivity.series.daily',
      color: '#10B981',
    },
  ],
  weekly: [
    {
      key: 'activeUsers',
      labelKey: 'admin.charts.userActivity.series.weekly',
      color: '#8B5CF6',
    },
  ],
  monthly: [
    {
      key: 'activeUsers',
      labelKey: 'admin.charts.userActivity.series.monthly',
      color: '#0EA5E9',
    },
  ],
};

const SERIES_ENGAGEMENT = [
  {
    key: 'tasksCreated',
    labelKey: 'admin.charts.engagement.series.tasksCreated',
    color: '#6366F1',
  },
  {
    key: 'tasksCompleted',
    labelKey: 'admin.charts.engagement.series.tasksCompleted',
    color: '#10B981',
  },
  {
    key: 'notesCreated',
    labelKey: 'admin.charts.engagement.series.notesCreated',
    color: '#F59E0B',
  },
];

export function AdminDashboardPage() {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.resolvedLanguage || i18n.language;
  const [range, setRange] = useState('30d');

  const overviewQuery = useQuery({
    queryKey: ['admin', 'overview'],
    queryFn: async () => {
      const { data } = await apiClient.get('/admin/dashboard/overview');
      return data.data;
    },
  });

  const growthQuery = useQuery({
    queryKey: ['admin', 'user-growth', range],
    queryFn: async () => {
      const { data } = await apiClient.get('/admin/dashboard/user-growth', {
        params: { range },
      });
      return data.data;
    },
  });

  const activityQuery = useQuery({
    queryKey: ['admin', 'user-activity', range],
    queryFn: async () => {
      const { data } = await apiClient.get('/admin/dashboard/user-activity', {
        params: { range },
      });
      return data.data;
    },
  });

  const engagementQuery = useQuery({
    queryKey: ['admin', 'engagement', range],
    queryFn: async () => {
      const { data } = await apiClient.get('/admin/dashboard/engagement', {
        params: { range },
      });
      return data.data;
    },
  });

  const kpis = overviewQuery.data?.kpis;
  const isOverviewLoading = overviewQuery.isLoading;

  const kpiCards = [
    {
      key: 'totalUsers',
      label: t('admin.kpis.totalUsers.label'),
      tooltip: t('admin.kpis.totalUsers.tooltip'),
      value: kpis?.totalUsers,
      icon: Users,
      accent: '#6366F1',
      soft: '#EEF2FF',
    },
    {
      key: 'dau',
      label: t('admin.kpis.dau.label'),
      tooltip: t('admin.kpis.dau.tooltip'),
      value: kpis?.activeUsersToday,
      icon: Activity,
      accent: '#10B981',
      soft: '#ECFDF5',
    },
    {
      key: 'newUsersToday',
      label: t('admin.kpis.newUsersToday.label'),
      tooltip: t('admin.kpis.newUsersToday.tooltip'),
      value: kpis?.newUsersToday,
      icon: UserPlus,
      accent: '#F59E0B',
      soft: '#FFFBEB',
    },
    {
      key: 'wau',
      label: t('admin.kpis.wau.label'),
      tooltip: t('admin.kpis.wau.tooltip'),
      value: kpis?.activeUsersLast7Days,
      icon: CalendarDays,
      accent: '#8B5CF6',
      soft: '#F5F3FF',
    },
    {
      key: 'mau',
      label: t('admin.kpis.mau.label'),
      tooltip: t('admin.kpis.mau.tooltip'),
      value: kpis?.activeUsersLast30Days,
      icon: Globe,
      accent: '#0EA5E9',
      soft: '#F0F9FF',
    },
    {
      key: 'totalTasks',
      label: t('admin.kpis.totalTasks.label'),
      tooltip: t('admin.kpis.totalTasks.tooltip'),
      value: kpis?.totalTasks,
      icon: ListTodo,
      accent: '#EC4899',
      soft: '#FDF2F8',
    },
  ];

  return (
    <div>
      <PageHeader
        title={t('admin.title')}
        description={t('admin.description')}
        actions={
          <span
            title={overviewQuery.data?.generatedAt}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white px-3 py-1.5 text-xs text-slate-500"
          >
            <Globe className="h-3.5 w-3.5 text-[#6366F1]" />
            {APP_TIMEZONE}
            {overviewQuery.data?.generatedAt && (
              <span className="text-slate-400">
                · {formatDateTime(overviewQuery.data.generatedAt, currentLang)}
              </span>
            )}
          </span>
        }
      />

      {overviewQuery.isError && (
        <Card className="mb-5 border-rose-200 bg-rose-50/50">
          <CardContent className="flex items-center gap-2.5 text-sm text-rose-700 py-4">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{t('admin.loadError')}</span>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4 mb-5">
        {kpiCards.map((card) => (
          <AdminKpiCard
            key={card.key}
            label={card.label}
            tooltip={card.tooltip}
            value={card.value}
            icon={card.icon}
            accent={card.accent}
            soft={card.soft}
            isLoading={isOverviewLoading}
            isError={overviewQuery.isError}
            currentLang={currentLang}
          />
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 mb-5">
        <AdminChartCard
          title={t('admin.charts.userGrowth.title')}
          description={t('admin.charts.userGrowth.description')}
          icon={UserPlus}
          data={growthQuery.data?.series}
          bucketKey="date"
          series={SERIES_GROWTH}
          range={range}
          onRangeChange={setRange}
          isLoading={growthQuery.isLoading}
          isError={growthQuery.isError}
          emptyTitle={t('admin.charts.userGrowth.emptyTitle')}
          emptyDescription={t('admin.charts.userGrowth.emptyDescription')}
          totalLabel={t('admin.charts.userGrowth.total')}
          totalValue={growthQuery.data?.totalNewUsers}
        />

        <AdminChartCard
          title={t('admin.charts.userActivity.title')}
          description={t('admin.charts.userActivity.description')}
          icon={Activity}
          views={{
            daily: {
              data: activityQuery.data?.daily,
              bucketKey: 'date',
              series: SERIES_ACTIVITY.daily,
            },
            weekly: {
              data: activityQuery.data?.weekly,
              bucketKey: 'weekStart',
              series: SERIES_ACTIVITY.weekly,
            },
            monthly: {
              data: activityQuery.data?.monthly,
              bucketKey: 'month',
              series: SERIES_ACTIVITY.monthly,
            },
          }}
          range={range}
          onRangeChange={setRange}
          isLoading={activityQuery.isLoading}
          isError={activityQuery.isError}
          emptyTitle={t('admin.charts.userActivity.emptyTitle')}
          emptyDescription={t('admin.charts.userActivity.emptyDescription')}
        />
      </div>

      <AdminChartCard
        title={t('admin.charts.engagement.title')}
        description={t('admin.charts.engagement.description')}
        icon={HeartHandshake}
        data={engagementQuery.data?.series}
        bucketKey="date"
        series={SERIES_ENGAGEMENT}
        range={range}
        onRangeChange={setRange}
        isLoading={engagementQuery.isLoading}
        isError={engagementQuery.isError}
        emptyTitle={t('admin.charts.engagement.emptyTitle')}
        emptyDescription={t('admin.charts.engagement.emptyDescription')}
      />

      <Card className="mt-5">
        <CardContent className="py-4">
          <details className="group">
            <summary className="flex items-center gap-2 cursor-pointer list-none text-xs font-semibold text-[#0F172A]">
              <Info className="h-4 w-4 text-[#6366F1]" />
              <span>{t('admin.activityDefinition.title')}</span>
            </summary>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
              {t('admin.activityDefinition.body')}
            </p>
            <p className="mt-2 text-[11px] text-slate-400">
              {t('admin.timezoneNote')}
            </p>
          </details>
        </CardContent>
      </Card>
    </div>
  );
}
