import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowUpDown,
  NotebookPen,
  Pin,
  Plus,
  Search,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiClient } from '../api/client.js';
import { formatDate } from '../utils/formatters.js';
import {
  CATEGORY_BADGE_TONES,
  getNotePreviewText,
  NOTE_CATEGORIES,
  NOTE_SORT_OPTIONS,
} from '../utils/notes.js';
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  PageHeader,
} from '../components/ui/index.js';
import { NoteEditorForm } from '../components/notes/NoteEditorForm.jsx';

export function NotesPage() {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.resolvedLanguage || i18n.language;
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [selectedTag, setSelectedTag] = useState(
    () => (searchParams.get('tag') || '').trim().toLowerCase(),
  );
  const [sortBy, setSortBy] = useState('updatedAt');
  const [showForm, setShowForm] = useState(false);
  const [createError, setCreateError] = useState('');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['notes', { search, category, selectedTag, sortBy }],
    queryFn: async () => {
      const response = await apiClient.get('/notes', {
        params: {
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(category !== 'ALL' ? { category } : {}),
          ...(selectedTag ? { tag: selectedTag } : {}),
          sortBy,
          page: 1,
          limit: 50,
        },
      });
      return response.data;
    },
  });

  const { data: availableTags = [] } = useQuery({
    queryKey: ['notes-tags'],
    queryFn: async () => {
      const response = await apiClient.get('/notes/tags');
      return response.data?.data ?? [];
    },
  });

  const invalidateNotes = () => {
    queryClient.invalidateQueries({ queryKey: ['notes'] });
    queryClient.invalidateQueries({ queryKey: ['notes-tags'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const createMutation = useMutation({
    mutationFn: async (payload) => apiClient.post('/notes', payload),
    onSuccess: () => {
      invalidateNotes();
      setCreateError('');
      setShowForm(false);
    },
    onError: (err) => {
      setCreateError(err?.response?.data?.message || t('notes.createError'));
    },
  });

  const pinMutation = useMutation({
    mutationFn: async (noteId) => apiClient.patch(`/notes/${noteId}/pin`),
    onSuccess: invalidateNotes,
  });

  const deleteMutation = useMutation({
    mutationFn: async (noteId) => apiClient.delete(`/notes/${noteId}`),
    onSuccess: invalidateNotes,
  });

  const notes = data?.data ?? [];
  const hasActiveFilters =
    Boolean(search.trim()) || category !== 'ALL' || Boolean(selectedTag);

  const handleSelectTag = (tag) => {
    const nextTag = selectedTag === tag ? '' : tag;
    setSelectedTag(nextTag);
    const nextParams = new URLSearchParams(searchParams);
    if (nextTag) {
      nextParams.set('tag', nextTag);
    } else {
      nextParams.delete('tag');
    }
    setSearchParams(nextParams, { replace: true });
  };

  const clearFilters = () => {
    setSearch('');
    setCategory('ALL');
    setSelectedTag('');
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="min-w-0">
      <PageHeader
        title={t('notes.title')}
        description={t('notes.description')}
        actions={
          <Button
            size="sm"
            onClick={() => {
              setCreateError('');
              setShowForm((prev) => !prev);
            }}
          >
            <Plus className="h-4 w-4" />
            {t('notes.newNote')}
          </Button>
        }
      />

      {showForm && (
        <Card className="mb-6">
          <CardContent className="p-5 sm:p-6">
            <NoteEditorForm
              mode="create"
              isSubmitting={createMutation.isPending}
              submitError={createError}
              onSubmit={(payload) => createMutation.mutate(payload)}
              onCancel={() => {
                setCreateError('');
                setShowForm(false);
              }}
            />
          </CardContent>
        </Card>
      )}

      <Card className="mb-6">
        <CardContent className="p-4 space-y-3.5">
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <div className="relative flex-1 min-w-0">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('notes.searchPlaceholder')}
                aria-label={t('notes.searchPlaceholder')}
                className="w-full min-w-0 h-10 pl-9 pr-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-[#6366F1]/15 focus:border-[#6366F1]"
              />
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                aria-label={t('notes.filters.categoryLabel')}
                className="flex-1 sm:flex-initial h-10 rounded-xl border border-slate-200 bg-white px-3 text-base sm:text-sm text-[#0F172A] focus:outline-none focus:ring-4 focus:ring-[#6366F1]/15 focus:border-[#6366F1] cursor-pointer"
              >
                <option value="ALL">{t('notes.filters.allCategories')}</option>
                {NOTE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {t(`notes.categories.${cat}`)}
                  </option>
                ))}
              </select>

              <div className="relative flex-1 sm:flex-initial">
                <ArrowUpDown className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label={t('notes.sort.label')}
                  className="w-full h-10 rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-base sm:text-sm text-[#0F172A] focus:outline-none focus:ring-4 focus:ring-[#6366F1]/15 focus:border-[#6366F1] cursor-pointer"
                >
                  {NOTE_SORT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {t(`notes.sort.${opt}`)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {availableTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100">
              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 mr-1">
                <Tag className="h-3.5 w-3.5" />
                {t('notes.filters.tagsLabel')}
              </span>
              {availableTags.map((tag) => {
                const active = selectedTag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleSelectTag(tag)}
                    aria-pressed={active}
                    className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#6366F1] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-[#EEF2FF] hover:text-[#4F46E5]'
                    }`}
                  >
                    #{tag}
                  </button>
                );
              })}
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium text-slate-500 hover:text-[#0F172A] hover:bg-slate-100 transition-colors cursor-pointer ml-auto"
                >
                  <X className="h-3 w-3" />
                  {t('notes.filters.clear')}
                </button>
              )}
            </div>
          )}

          {availableTags.length === 0 && hasActiveFilters && (
            <div className="flex justify-end pt-1 border-t border-slate-100">
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium text-slate-500 hover:text-[#0F172A] hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="h-3 w-3" />
                {t('notes.filters.clear')}
              </button>
            </div>
          )}
        </CardContent>
      </Card>

      {isError && (
        <Card className="mb-6 border-rose-200 bg-rose-50/50">
          <CardContent className="py-3.5 text-sm text-rose-700">
            {t('notes.loadError')}
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, index) => (
            <Card key={index}>
              <CardContent className="space-y-3">
                <div className="h-4 w-24 rounded bg-slate-100 animate-pulse" />
                <div className="h-5 w-3/4 rounded bg-slate-200/70 animate-pulse" />
                <div className="space-y-2 pt-1">
                  <div className="h-3.5 w-full rounded bg-slate-100 animate-pulse" />
                  <div className="h-3.5 w-5/6 rounded bg-slate-100 animate-pulse" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : notes.length === 0 ? (
        <Card>
          <EmptyState
            icon={NotebookPen}
            title={
              hasActiveFilters
                ? t('notes.emptyFilteredTitle')
                : t('notes.emptyTitle')
            }
            description={
              hasActiveFilters
                ? t('notes.emptyFilteredDescription')
                : t('notes.emptyDescription')
            }
            action={
              hasActiveFilters ? (
                <Button variant="secondary" size="sm" onClick={clearFilters}>
                  {t('notes.filters.clear')}
                </Button>
              ) : null
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {notes.map((note) => {
            const noteCategory = note.category || 'OTHER';
            const noteTags = Array.isArray(note.tags) ? note.tags : [];
            const preview = getNotePreviewText(note.content, 160);

            return (
              <Card
                key={note.id}
                className="flex flex-col justify-between hover:border-[#6366F1]/40 transition-colors min-w-0 group"
              >
                <Link
                  to={`/notes/${note.id}`}
                  className="block p-5 flex-1 min-w-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#6366F1]/15 rounded-t-2xl"
                >
                  <div className="flex items-center justify-between gap-2 mb-2.5 flex-wrap">
                    <Badge
                      tone={CATEGORY_BADGE_TONES[noteCategory] || 'neutral'}
                      className="shrink-0"
                    >
                      {t(`notes.categories.${noteCategory}`)}
                    </Badge>
                    {note.isPinned && (
                      <Badge tone="indigo" className="shrink-0">
                        <Pin className="h-3 w-3 mr-1" />
                        {t('notes.pinnedBadge')}
                      </Badge>
                    )}
                  </div>

                  <h3 className="text-sm font-semibold text-[#0F172A] group-hover:text-[#4F46E5] transition-colors line-clamp-1 mb-1.5">
                    {note.title}
                  </h3>

                  <p className="text-sm text-slate-600 line-clamp-3 break-words">
                    {preview}
                  </p>

                  {noteTags.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1 mt-3">
                      {noteTags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-medium"
                        >
                          #{tag}
                        </span>
                      ))}
                      {noteTags.length > 3 && (
                        <span className="text-[11px] text-slate-400 font-medium px-1">
                          +{noteTags.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                </Link>

                <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-400 truncate">
                    {formatDate(note.updatedAt, currentLang)}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => pinMutation.mutate(note.id)}
                      aria-label={
                        note.isPinned ? t('notes.unpinNote') : t('notes.pinNote')
                      }
                    >
                      <Pin
                        className={`h-4 w-4 ${note.isPinned ? 'text-[#6366F1]' : 'text-slate-400'}`}
                      />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteMutation.mutate(note.id)}
                      aria-label={t('notes.deleteNote')}
                    >
                      <Trash2 className="h-4 w-4 text-slate-400 hover:text-rose-600" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
