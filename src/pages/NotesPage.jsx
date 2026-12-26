import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { NotebookPen, Pin, Plus, Search, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiClient } from '../api/client.js';
import { formatDate } from '../utils/formatters.js';
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  Input,
  PageHeader,
  Textarea,
} from '../components/ui/index.js';

export function NotesPage() {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.resolvedLanguage || i18n.language;
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [newNote, setNewNote] = useState({ title: '', content: '' });

  const { data, isLoading, isError } = useQuery({
    queryKey: ['notes', { search }],
    queryFn: async () => {
      const response = await apiClient.get('/notes', {
        params: {
          ...(search.trim() ? { search: search.trim() } : {}),
          page: 1,
          limit: 20,
        },
      });
      return response.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async (payload) => apiClient.post('/notes', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notes'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setNewNote({ title: '', content: '' });
      setShowForm(false);
    },
  });

  const pinMutation = useMutation({
    mutationFn: async (noteId) => apiClient.patch(`/notes/${noteId}/pin`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notes'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (noteId) => apiClient.delete(`/notes/${noteId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notes'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const notes = data?.data ?? [];

  function handleCreate(event) {
    event.preventDefault();
    if (!newNote.title.trim() || !newNote.content.trim()) return;
    createMutation.mutate({
      title: newNote.title.trim(),
      content: newNote.content.trim(),
    });
  }

  return (
    <div>
      <PageHeader
        title={t('notes.title')}
        description={t('notes.description')}
        actions={
          <Button size="sm" onClick={() => setShowForm((prev) => !prev)}>
            <Plus className="h-4 w-4" />
            {t('notes.newNote')}
          </Button>
        }
      />

      {showForm && (
        <Card className="mb-6">
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-4">
              <Input
                id="note-title"
                label={t('notes.form.titleLabel')}
                placeholder={t('notes.form.titlePlaceholder')}
                required
                value={newNote.title}
                onChange={(e) => setNewNote((prev) => ({ ...prev, title: e.target.value }))}
              />
              <Textarea
                id="note-content"
                label={t('notes.form.contentLabel')}
                placeholder={t('notes.form.contentPlaceholder')}
                required
                value={newNote.content}
                onChange={(e) =>
                  setNewNote((prev) => ({ ...prev, content: e.target.value }))
                }
              />
              <div className="flex gap-2">
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? t('notes.form.submitting') : t('notes.form.submit')}
                </Button>
                <Button variant="secondary" onClick={() => setShowForm(false)}>
                  {t('notes.form.cancel')}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="relative max-w-sm mb-6">
        <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('notes.searchPlaceholder')}
          className="w-full h-10 pl-9 pr-3 rounded-xl bg-white border border-slate-200 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-[#6366F1]/15 focus:border-[#6366F1]"
        />
      </div>

      {isError && (
        <Card className="mb-6 border-rose-200 bg-rose-50/50">
          <CardContent className="py-3.5 text-sm text-rose-700">
            {t('notes.loadError')}
          </CardContent>
        </Card>
      )}

      {!isLoading && notes.length === 0 ? (
        <Card>
          <EmptyState
            icon={NotebookPen}
            title={t('notes.emptyTitle')}
            description={t('notes.emptyDescription')}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {notes.map((note) => (
            <Card key={note.id} className="flex flex-col justify-between hover:border-slate-300 transition-colors">
              <CardContent>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h3 className="text-sm font-semibold text-[#0F172A] line-clamp-1">
                    {note.title}
                  </h3>
                  {note.isPinned && (
                    <Badge tone="indigo" className="shrink-0">
                      {t('notes.pinnedBadge')}
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-slate-600 line-clamp-4 whitespace-pre-wrap">
                  {note.content}
                </p>
              </CardContent>
              <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-400">
                  {formatDate(note.updatedAt, currentLang)}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => pinMutation.mutate(note.id)}
                    aria-label={note.isPinned ? t('notes.unpinNote') : t('notes.pinNote')}
                  >
                    <Pin className={`h-4 w-4 ${note.isPinned ? 'text-[#6366F1]' : 'text-slate-400'}`} />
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
          ))}
        </div>
      )}
    </div>
  );
}
