import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  BookOpen,
  Clock,
  Layers,
  Link2,
  Pencil,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiClient } from '../api/client.js';
import { formatDateTime, formatNumber } from '../utils/formatters.js';
import {
  CATEGORY_BADGE_TONES,
  FLASHCARD_STATES,
  NOTE_CATEGORIES,
  STATE_BADGE_TONES,
} from '../utils/flashcards.js';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  PageHeader,
} from '../components/ui/index.js';
import { FlashcardEditorModal } from '../components/flashcards/FlashcardEditorModal.jsx';

const PAGE_LIMIT = 10;

export function FlashcardsPage() {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.resolvedLanguage || i18n.language;
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [page, setPage] = useState(1);

  const [editorState, setEditorState] = useState({
    open: false,
    mode: 'create',
    card: null,
  });
  const [editorError, setEditorError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const statsQuery = useQuery({
    queryKey: ['flashcards', 'stats'],
    queryFn: async () => {
      const response = await apiClient.get('/flashcards/stats');
      return response.data?.data;
    },
  });

  const tagsQuery = useQuery({
    queryKey: ['flashcards', 'tags'],
    queryFn: async () => {
      const response = await apiClient.get('/flashcards/tags');
      return response.data?.data ?? [];
    },
  });

  const duePreviewQuery = useQuery({
    queryKey: ['flashcards', 'due', { page: 1, limit: 5 }],
    queryFn: async () => {
      const response = await apiClient.get('/flashcards/due', {
        params: { page: 1, limit: 5 },
      });
      return response.data;
    },
  });

  const listParams = useMemo(() => {
    const params = {
      page,
      limit: PAGE_LIMIT,
      sortBy: 'updatedAt',
    };
    if (search.trim()) params.search = search.trim();
    if (category) params.category = category;
    if (stateFilter) params.state = stateFilter;
    if (tagFilter) params.tag = tagFilter;
    return params;
  }, [page, search, category, stateFilter, tagFilter]);

  const listQuery = useQuery({
    queryKey: ['flashcards', 'list', listParams],
    queryFn: async () => {
      const response = await apiClient.get('/flashcards', {
        params: listParams,
      });
      return response.data;
    },
    placeholderData: (prev) => prev,
  });

  const invalidateFlashcards = () => {
    queryClient.invalidateQueries({ queryKey: ['flashcards'] });
  };

  const createMutation = useMutation({
    mutationFn: async (payload) => apiClient.post('/flashcards', payload),
    onSuccess: () => {
      invalidateFlashcards();
      setEditorError('');
      setEditorState({ open: false, mode: 'create', card: null });
    },
    onError: (err) => {
      const msg = err?.response?.data?.message;
      setEditorError(
        Array.isArray(msg) ? msg.join(', ') : msg || t('flashcards.form.saveError'),
      );
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, payload }) =>
      apiClient.patch(`/flashcards/${id}`, payload),
    onSuccess: () => {
      invalidateFlashcards();
      setEditorError('');
      setEditorState({ open: false, mode: 'create', card: null });
    },
    onError: (err) => {
      const msg = err?.response?.data?.message;
      setEditorError(
        Array.isArray(msg) ? msg.join(', ') : msg || t('flashcards.form.saveError'),
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => apiClient.delete(`/flashcards/${id}`),
    onSuccess: () => {
      invalidateFlashcards();
      setDeleteTarget(null);
    },
  });

  const stats = statsQuery.data ?? {
    totalCards: 0,
    newCount: 0,
    learningCount: 0,
    reviewCount: 0,
    dueCount: 0,
    overdueCount: 0,
    reviewedToday: 0,
    totalLapses: 0,
  };

  const cards = listQuery.data?.data ?? [];
  const pagination = listQuery.data?.pagination ?? {
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 0,
  };
  const dueCards = duePreviewQuery.data?.data ?? [];
  const dueTotal = duePreviewQuery.data?.pagination?.total ?? stats.dueCount;
  const availableTags = tagsQuery.data ?? [];

  const categoryBreakdown = useMemo(() => {
    const counts = new Map();
    for (const card of cards) {
      const cat = card.category || 'OTHER';
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [cards]);

  const hasFilters = Boolean(
    search.trim() || category || stateFilter || tagFilter,
  );

  const handleClearFilters = () => {
    setSearch('');
    setCategory('');
    setStateFilter('');
    setTagFilter('');
    setPage(1);
  };

  const statItems = [
    {
      key: 'total',
      label: t('flashcards.stats.total'),
      value: stats.totalCards,
      icon: Layers,
      tone: 'text-[#6366F1] bg-[#EEF2FF]',
    },
    {
      key: 'dueToday',
      label: t('flashcards.stats.dueToday'),
      value: stats.dueCount,
      icon: Clock,
      tone: 'text-amber-600 bg-amber-50',
    },
    {
      key: 'new',
      label: t('flashcards.stats.new'),
      value: stats.newCount,
      icon: Sparkles,
      tone: 'text-indigo-600 bg-indigo-50',
    },
    {
      key: 'learning',
      label: t('flashcards.stats.learning'),
      value: stats.learningCount,
      icon: BookOpen,
      tone: 'text-orange-600 bg-orange-50',
    },
    {
      key: 'review',
      label: t('flashcards.stats.review'),
      value: stats.reviewCount,
      icon: Layers,
      tone: 'text-emerald-600 bg-emerald-50',
    },
    {
      key: 'overdue',
      label: t('flashcards.stats.overdue'),
      value: stats.overdueCount,
      icon: AlertCircle,
      tone: 'text-rose-600 bg-rose-50',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('flashcards.title')}
        description={t('flashcards.description')}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setEditorError('');
                setEditorState({ open: true, mode: 'create', card: null });
              }}
            >
              <Plus className="h-4 w-4" />
              {t('flashcards.createCard')}
            </Button>
            <Link to="/flashcards/review">
              <Button size="sm">
                <Play className="h-4 w-4" />
                {t('flashcards.startReviewing')}
              </Button>
            </Link>
          </div>
        }
      />

      {(listQuery.isError || statsQuery.isError) && (
        <Card className="border-rose-200 bg-rose-50/50">
          <CardContent className="py-3.5 text-sm text-rose-700 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{t('flashcards.loadError')}</span>
          </CardContent>
        </Card>
      )}

      {/* Summary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        {statItems.map(({ key, label, value, icon: Icon, tone }) => (
          <Card key={key}>
            <CardContent className="p-4 flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs text-slate-500 truncate">{label}</p>
                <p className="mt-1 text-xl font-semibold text-[#0F172A]">
                  {statsQuery.isLoading
                    ? t('common.notSet')
                    : formatNumber(value, currentLang)}
                </p>
              </div>
              <div
                className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${tone}`}
              >
                <Icon className="h-4 w-4" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Reviewed today & lapses compact strip */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
        <span>
          {t('flashcards.stats.reviewedToday')}:{' '}
          <strong className="text-[#0F172A]">
            {formatNumber(stats.reviewedToday, currentLang)}
          </strong>
        </span>
        <span>
          {t('flashcards.stats.totalLapses')}:{' '}
          <strong className="text-[#0F172A]">
            {formatNumber(stats.totalLapses, currentLang)}
          </strong>
        </span>
      </div>

      {/* Due preview & category breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <h2 className="text-sm font-semibold text-[#0F172A]">
              {t('flashcards.sections.dueNow')}
            </h2>
            <Link
              to="/flashcards/review"
              className="text-xs font-medium text-[#6366F1] hover:text-[#4F46E5] whitespace-nowrap"
            >
              {t('flashcards.sections.viewAllDue', {
                count: formatNumber(dueTotal, currentLang),
              })}
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {dueCards.length === 0 ? (
              <EmptyState
                icon={Sparkles}
                title={t('flashcards.review.emptyTitle')}
                description={t('flashcards.review.emptyDescription')}
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {dueCards.map((card) => (
                  <li
                    key={card.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-3"
                  >
                    <Link
                      to={`/flashcards/${card.id}`}
                      className="min-w-0 flex-1 hover:text-[#4F46E5] transition-colors"
                    >
                      <p className="text-sm font-medium text-[#0F172A] truncate">
                        {card.question}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {t('flashcards.dueDate', {
                          date: formatDateTime(card.dueAt, currentLang),
                        })}
                      </p>
                    </Link>
                    <Badge tone={STATE_BADGE_TONES[card.state] || 'neutral'}>
                      {t(`flashcards.states.${card.state}`)}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-sm font-semibold text-[#0F172A]">
              {t('flashcards.stats.categoryBreakdown')}
            </h2>
          </CardHeader>
          <CardContent>
            {categoryBreakdown.length === 0 ? (
              <p className="text-xs text-slate-500">
                {t('flashcards.emptyTitle')}
              </p>
            ) : (
              <ul className="space-y-2.5">
                {categoryBreakdown.map(([cat, count]) => (
                  <li
                    key={cat}
                    className="flex items-center justify-between gap-2"
                  >
                    <Badge tone={CATEGORY_BADGE_TONES[cat] || 'neutral'}>
                      {t(`notes.categories.${cat}`)}
                    </Badge>
                    <span className="text-sm font-medium text-[#0F172A]">
                      {formatNumber(count, currentLang)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Filters + list */}
      <Card>
        <CardHeader className="flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold text-[#0F172A]">
            {t('flashcards.sections.allCards')}
          </h2>
          {hasFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="text-xs font-medium text-[#6366F1] hover:text-[#4F46E5] cursor-pointer self-start sm:self-auto"
            >
              {t('flashcards.clearFilters')}
            </button>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={t('flashcards.searchPlaceholder')}
                aria-label={t('flashcards.searchPlaceholder')}
                className="block w-full h-10 rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-[#0F172A] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#6366F1]/20 focus-visible:border-[#6366F1]"
              />
            </div>

            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              aria-label={t('flashcards.allCategories')}
              className="block w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-[#0F172A] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#6366F1]/20 focus-visible:border-[#6366F1]"
            >
              <option value="">{t('flashcards.allCategories')}</option>
              {NOTE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {t(`notes.categories.${cat}`)}
                </option>
              ))}
            </select>

            <select
              value={stateFilter}
              onChange={(e) => {
                setStateFilter(e.target.value);
                setPage(1);
              }}
              aria-label={t('flashcards.allStates')}
              className="block w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-[#0F172A] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#6366F1]/20 focus-visible:border-[#6366F1]"
            >
              <option value="">{t('flashcards.allStates')}</option>
              {FLASHCARD_STATES.map((st) => (
                <option key={st} value={st}>
                  {t(`flashcards.states.${st}`)}
                </option>
              ))}
            </select>

            <select
              value={tagFilter}
              onChange={(e) => {
                setTagFilter(e.target.value);
                setPage(1);
              }}
              aria-label={t('flashcards.allTags')}
              className="block w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-[#0F172A] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#6366F1]/20 focus-visible:border-[#6366F1]"
            >
              <option value="">{t('flashcards.allTags')}</option>
              {availableTags.map((tag) => (
                <option key={tag} value={tag}>
                  #{tag}
                </option>
              ))}
            </select>
          </div>

          {listQuery.isLoading ? (
            <div className="space-y-3 py-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-16 rounded-xl bg-slate-100 animate-pulse"
                />
              ))}
            </div>
          ) : cards.length === 0 ? (
            <EmptyState
              icon={Layers}
              title={
                hasFilters
                  ? t('flashcards.emptyFilteredTitle')
                  : t('flashcards.emptyTitle')
              }
              description={
                hasFilters
                  ? t('flashcards.emptyFilteredDescription')
                  : t('flashcards.emptyDescription')
              }
            />
          ) : (
            <ul className="divide-y divide-slate-100 -mx-5 sm:-mx-6">
              {cards.map((card) => (
                <li
                  key={card.id}
                  className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/60 transition-colors"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <Link
                      to={`/flashcards/${card.id}`}
                      className="block text-sm font-medium text-[#0F172A] hover:text-[#4F46E5] transition-colors truncate"
                    >
                      {card.question}
                    </Link>
                    <p className="text-xs text-slate-500 line-clamp-1">
                      {card.answer}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <Badge tone={STATE_BADGE_TONES[card.state] || 'neutral'}>
                        {t(`flashcards.states.${card.state}`)}
                      </Badge>
                      <Badge
                        tone={CATEGORY_BADGE_TONES[card.category] || 'neutral'}
                      >
                        {t(`notes.categories.${card.category}`)}
                      </Badge>
                      {card.note && (
                        <Link
                          to={`/notes/${card.note.id}`}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6366F1] hover:underline"
                        >
                          <Link2 className="h-3 w-3" />
                          {card.note.title}
                        </Link>
                      )}
                      {Array.isArray(card.tags) &&
                        card.tags.map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => {
                              setTagFilter(tag);
                              setPage(1);
                            }}
                            className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 hover:bg-[#EEF2FF] hover:text-[#4F46E5] text-[11px] font-medium cursor-pointer"
                          >
                            #{tag}
                          </button>
                        ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setEditorError('');
                        setEditorState({ open: true, mode: 'edit', card });
                      }}
                      aria-label={t('flashcards.editCard')}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => setDeleteTarget(card)}
                      aria-label={t('flashcards.deleteCard')}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-100">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={pagination.page <= 1}
              >
                {t('flashcards.previousPage')}
              </Button>
              <span className="text-xs text-slate-500">
                {t('flashcards.pageIndicator', {
                  page: formatNumber(pagination.page, currentLang),
                  totalPages: formatNumber(pagination.totalPages, currentLang),
                })}
              </span>
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  setPage((p) => Math.min(pagination.totalPages, p + 1))
                }
                disabled={pagination.page >= pagination.totalPages}
              >
                {t('flashcards.nextPage')}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {editorState.open && (
        <FlashcardEditorModal
          mode={editorState.mode}
          initialCard={editorState.card}
          availableTags={availableTags}
          isSubmitting={createMutation.isPending || updateMutation.isPending}
          submitError={editorError}
          onClose={() => {
            setEditorError('');
            setEditorState({ open: false, mode: 'create', card: null });
          }}
          onSubmit={(payload) => {
            if (editorState.mode === 'edit' && editorState.card) {
              updateMutation.mutate({ id: editorState.card.id, payload });
            } else {
              createMutation.mutate(payload);
            }
          }}
        />
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-flashcard-title"
        >
          <button
            type="button"
            className="absolute inset-0 bg-slate-900/40"
            aria-label={t('common.close')}
            onClick={() => {
              if (!deleteMutation.isPending) setDeleteTarget(null);
            }}
          />
          <div className="relative w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-xl">
            <div>
              <h2
                id="delete-flashcard-title"
                className="text-base font-semibold text-[#0F172A]"
              >
                {t('flashcards.deleteModal.title')}
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                {t('flashcards.deleteModal.description')}
              </p>
            </div>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <Button
                variant="secondary"
                onClick={() => setDeleteTarget(null)}
                disabled={deleteMutation.isPending}
              >
                {t('flashcards.deleteModal.cancel')}
              </Button>
              <Button
                variant="danger"
                onClick={() => deleteMutation.mutate(deleteTarget.id)}
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending
                  ? t('flashcards.deleteModal.deleting')
                  : t('flashcards.deleteModal.confirm')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
