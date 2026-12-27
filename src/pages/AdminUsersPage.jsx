import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Search,
  Users,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiClient } from '../api/client.js';
import {
  formatDate,
  formatDateTime,
  formatNumber,
} from '../utils/formatters.js';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  Input,
  PageHeader,
} from '../components/ui/index.js';

const LIMIT = 10;
const ACTIVITY_FILTERS = ['all', '7d', '30d'];

function useDebouncedValue(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

function SortButton({ label, field, sortBy, sortOrder, onSort, currentLang }) {
  const isActive = sortBy === field;
  const Icon = isActive && sortOrder === 'asc' ? ArrowUp : ArrowDown;

  return (
    <button
      type="button"
      onClick={() => onSort(field)}
      className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-slate-500 hover:text-[#4F46E5] transition-colors cursor-pointer"
    >
      <span>{label}</span>
      <Icon
        className={`h-3 w-3 ${isActive ? 'text-[#4F46E5]' : 'text-slate-300'}`}
      />
    </button>
  );
}

export function AdminUsersPage() {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.resolvedLanguage || i18n.language;

  const [search, setSearch] = useState('');
  const [activity, setActivity] = useState('all');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebouncedValue(search.trim());

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, activity, sortBy, sortOrder]);

  const usersQuery = useQuery({
    queryKey: [
      'admin',
      'users',
      { page, limit: LIMIT, search: debouncedSearch, activity, sortBy, sortOrder },
    ],
    queryFn: async () => {
      const { data } = await apiClient.get('/admin/users', {
        params: {
          page,
          limit: LIMIT,
          search: debouncedSearch || undefined,
          activity,
          sortBy,
          sortOrder,
        },
      });
      return data.data;
    },
    placeholderData: (previousData) => previousData,
  });

  const data = usersQuery.data;
  const users = data?.users ?? [];
  const pagination = data?.pagination ?? { page: 1, limit: LIMIT, total: 0, totalPages: 1 };

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  const clearFilters = () => {
    setSearch('');
    setActivity('all');
  };

  const hasFilters = Boolean(search) || activity !== 'all';
  const from = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const to = Math.min(pagination.page * pagination.limit, pagination.total);

  return (
    <div>
      <PageHeader
        title={t('admin.users.title')}
        description={t('admin.users.description')}
      />

      <Card className="overflow-hidden">
        <CardHeader className="flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative w-full lg:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('admin.users.searchPlaceholder')}
              aria-label={t('admin.users.searchAriaLabel')}
              className="pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
            <div
              className="inline-flex items-center gap-1 rounded-xl bg-[#F8FAFC] border border-slate-200/80 p-1"
              role="group"
              aria-label={t('admin.users.activityFilterLabel')}
            >
              {ACTIVITY_FILTERS.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setActivity(value)}
                  aria-pressed={activity === value}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all duration-150 cursor-pointer whitespace-nowrap ${
                    activity === value
                      ? 'bg-white text-[#4F46E5] shadow-xs border border-slate-200/80'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  {t(`admin.users.activityFilters.${value}`)}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <select
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
                aria-label={t('admin.users.sortByLabel')}
                className="h-10 sm:h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-base sm:text-xs font-medium text-[#0F172A] focus:outline-none focus:ring-4 focus:ring-[#6366F1]/15 focus:border-[#6366F1] cursor-pointer"
              >
                <option value="createdAt">
                  {t('admin.users.sortBy.createdAt')}
                </option>
                <option value="lastActiveAt">
                  {t('admin.users.sortBy.lastActiveAt')}
                </option>
              </select>
              <select
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value)}
                aria-label={t('admin.users.sortOrderLabel')}
                className="h-10 sm:h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-base sm:text-xs font-medium text-[#0F172A] focus:outline-none focus:ring-4 focus:ring-[#6366F1]/15 focus:border-[#6366F1] cursor-pointer"
              >
                <option value="desc">{t('admin.users.sortOrder.desc')}</option>
                <option value="asc">{t('admin.users.sortOrder.asc')}</option>
              </select>
            </div>

            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <X className="h-3.5 w-3.5" />
                {t('admin.users.clearFilters')}
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {usersQuery.isError ? (
            <div className="flex flex-col items-center justify-center text-center gap-2 py-12 px-4 text-rose-700">
              <AlertCircle className="h-5 w-5" />
              <p className="text-sm">{t('admin.users.loadError')}</p>
            </div>
          ) : usersQuery.isLoading ? (
            <div className="p-5 space-y-3" aria-label={t('common.loading')}>
              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="h-12 rounded-xl bg-slate-100/80 animate-pulse"
                />
              ))}
            </div>
          ) : users.length === 0 ? (
            <EmptyState
              icon={Users}
              title={t('admin.users.emptyTitle')}
              description={t('admin.users.emptyDescription')}
              action={
                hasFilters ? (
                  <Button variant="secondary" size="sm" onClick={clearFilters}>
                    {t('admin.users.clearFilters')}
                  </Button>
                ) : null
              }
            />
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F8FAFC] border-y border-slate-200/80">
                    <tr>
                      <th className="px-5 py-3 font-medium text-slate-500">
                        {t('admin.users.columns.name')}
                      </th>
                      <th className="px-5 py-3 font-medium text-slate-500">
                        {t('admin.users.columns.email')}
                      </th>
                      <th className="px-5 py-3">
                        <SortButton
                          label={t('admin.users.columns.registered')}
                          field="createdAt"
                          sortBy={sortBy}
                          sortOrder={sortOrder}
                          onSort={handleSort}
                          currentLang={currentLang}
                        />
                      </th>
                      <th className="px-5 py-3">
                        <SortButton
                          label={t('admin.users.columns.lastActive')}
                          field="lastActiveAt"
                          sortBy={sortBy}
                          sortOrder={sortOrder}
                          onSort={handleSort}
                          currentLang={currentLang}
                        />
                      </th>
                      <th className="px-5 py-3 text-right font-medium text-slate-500">
                        {t('admin.users.columns.totalTasks')}
                      </th>
                      <th className="px-5 py-3 font-medium text-slate-500">
                        {t('admin.users.columns.status')}
                      </th>
                      <th className="px-5 py-3 font-medium text-slate-500">
                        {t('admin.users.columns.role')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.map((user) => (
                      <tr
                        key={user.id}
                        className="hover:bg-slate-50/70 transition-colors"
                      >
                        <td className="px-5 py-3.5 font-medium text-[#0F172A]">
                          {user.name}
                        </td>
                        <td className="px-5 py-3.5 text-slate-600 break-all">
                          {user.email}
                        </td>
                        <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">
                          {formatDate(user.createdAt, currentLang)}
                        </td>
                        <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">
                          {user.lastActiveAt
                            ? formatDateTime(user.lastActiveAt, currentLang)
                            : t('admin.users.never')}
                        </td>
                        <td className="px-5 py-3.5 text-right font-semibold tabular-nums text-[#0F172A]">
                          {formatNumber(user.totalTasks, currentLang)}
                        </td>
                        <td className="px-5 py-3.5">
                          <Badge
                            tone={user.status === 'ACTIVE' ? 'success' : 'neutral'}
                          >
                            {t(
                              user.status === 'ACTIVE'
                                ? 'admin.users.status.active'
                                : 'admin.users.status.inactive',
                            )}
                          </Badge>
                        </td>
                        <td className="px-5 py-3.5">
                          <Badge
                            tone={user.role === 'ADMIN' ? 'indigo' : 'neutral'}
                          >
                            {t(`admin.users.role.${user.role}`)}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile cards */}
              <div className="md:hidden divide-y divide-slate-100">
                {users.map((user) => (
                  <div key={user.id} className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0F172A] truncate">
                          {user.name}
                        </p>
                        <p className="text-xs text-slate-500 break-all">
                          {user.email}
                        </p>
                      </div>
                      <Badge
                        tone={user.status === 'ACTIVE' ? 'success' : 'neutral'}
                      >
                        {t(
                          user.status === 'ACTIVE'
                            ? 'admin.users.status.active'
                            : 'admin.users.status.inactive',
                        )}
                      </Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-slate-400">
                          {t('admin.users.columns.registered')}
                        </span>
                        <p className="font-medium text-slate-700">
                          {formatDate(user.createdAt, currentLang)}
                        </p>
                      </div>
                      <div>
                        <span className="text-slate-400">
                          {t('admin.users.columns.lastActive')}
                        </span>
                        <p className="font-medium text-slate-700">
                          {user.lastActiveAt
                            ? formatDateTime(user.lastActiveAt, currentLang)
                            : t('admin.users.never')}
                        </p>
                      </div>
                      <div>
                        <span className="text-slate-400">
                          {t('admin.users.columns.totalTasks')}
                        </span>
                        <p className="font-semibold text-[#0F172A]">
                          {formatNumber(user.totalTasks, currentLang)}
                        </p>
                      </div>
                      <div>
                        <span className="text-slate-400">
                          {t('admin.users.columns.role')}
                        </span>
                        <p className="font-medium text-slate-700">
                          {t(`admin.users.role.${user.role}`)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>

        {!usersQuery.isError && pagination.total > 0 && (
          <div className="px-5 py-3.5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <p className="text-xs text-slate-500">
              {t('admin.users.pagination.summary', {
                from: formatNumber(from, currentLang),
                to: formatNumber(to, currentLang),
                total: formatNumber(pagination.total, currentLang),
              })}
            </p>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 mr-1">
                {t('admin.users.pagination.page', {
                  page: formatNumber(pagination.page, currentLang),
                  totalPages: formatNumber(pagination.totalPages, currentLang),
                })}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={pagination.page <= 1}
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                aria-label={t('admin.users.pagination.previous')}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() =>
                  setPage((prev) => Math.min(pagination.totalPages, prev + 1))
                }
                aria-label={t('admin.users.pagination.next')}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
