import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Clock,
  Pencil,
  Pin,
  Tag,
  Trash2,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiClient } from '../api/client.js';
import { formatDateTime } from '../utils/formatters.js';
import { CATEGORY_BADGE_TONES, sanitizeNoteHtml } from '../utils/notes.js';
import { Badge, Button, Card, CardContent } from '../components/ui/index.js';
import { NoteEditorForm } from '../components/notes/NoteEditorForm.jsx';

export function NoteDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t, i18n } = useTranslation();
  const currentLang = i18n.resolvedLanguage || i18n.language;

  const [isEditing, setIsEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [editError, setEditError] = useState('');

  const { data: note, isLoading, isError } = useQuery({
    queryKey: ['note', id],
    queryFn: async () => {
      const response = await apiClient.get(`/notes/${id}`);
      return response.data?.data;
    },
    enabled: Boolean(id),
  });

  const invalidateNotes = () => {
    queryClient.invalidateQueries({ queryKey: ['notes'] });
    queryClient.invalidateQueries({ queryKey: ['notes-tags'] });
    queryClient.invalidateQueries({ queryKey: ['note', id] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const updateMutation = useMutation({
    mutationFn: async (payload) => apiClient.patch(`/notes/${id}`, payload),
    onSuccess: (response) => {
      const updated = response?.data?.data;
      if (updated) {
        queryClient.setQueryData(['note', id], updated);
      }
      invalidateNotes();
      setEditError('');
      setIsEditing(false);
    },
    onError: (err) => {
      setEditError(
        err?.response?.data?.message || t('notes.detail.updateError'),
      );
    },
  });

  const pinMutation = useMutation({
    mutationFn: async () => apiClient.patch(`/notes/${id}/pin`),
    onSuccess: (response) => {
      const updated = response?.data?.data;
      if (updated) {
        queryClient.setQueryData(['note', id], updated);
      }
      invalidateNotes();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => apiClient.delete(`/notes/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notes'] });
      queryClient.invalidateQueries({ queryKey: ['notes-tags'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.removeQueries({ queryKey: ['note', id] });
      navigate('/notes', { replace: true });
    },
  });

  if (isLoading) {
    return (
      <div className="max-w-4xl space-y-4">
        <div className="h-5 w-28 rounded-lg bg-slate-200/70 animate-pulse" />
        <Card>
          <CardContent className="space-y-4 p-6">
            <div className="h-8 w-2/3 rounded-xl bg-slate-200/70 animate-pulse" />
            <div className="h-4 w-1/3 rounded-lg bg-slate-100 animate-pulse" />
            <div className="space-y-2.5 pt-4">
              <div className="h-4 w-full rounded bg-slate-100 animate-pulse" />
              <div className="h-4 w-5/6 rounded bg-slate-100 animate-pulse" />
              <div className="h-4 w-4/6 rounded bg-slate-100 animate-pulse" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isError || !note) {
    return (
      <div className="max-w-4xl space-y-4">
        <Link
          to="/notes"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0F172A] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('notes.detail.backToNotes')}
        </Link>

        <Card className="border-rose-200 bg-rose-50/40">
          <CardContent className="py-10 flex flex-col items-center text-center gap-3">
            <AlertCircle className="h-8 w-8 text-rose-500" />
            <h1 className="text-lg font-semibold text-[#0F172A]">
              {t('notes.detail.notFoundTitle')}
            </h1>
            <p className="text-sm text-slate-600 max-w-md">
              {t('notes.detail.notFoundDescription')}
            </p>
            <Link to="/notes" className="mt-1">
              <Button variant="secondary" size="sm">
                {t('notes.detail.backToNotes')}
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const category = note.category || 'OTHER';
  const tags = Array.isArray(note.tags) ? note.tags : [];
  const safeHtml = sanitizeNoteHtml(note.content);

  return (
    <div className="max-w-4xl space-y-5 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/notes"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0F172A] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('notes.detail.backToNotes')}
        </Link>

        {!isEditing && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => pinMutation.mutate()}
              disabled={pinMutation.isPending}
            >
              <Pin
                className={`h-4 w-4 ${note.isPinned ? 'text-[#6366F1]' : 'text-slate-500'}`}
              />
              {note.isPinned ? t('notes.unpinNote') : t('notes.pinNote')}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setEditError('');
                setIsEditing(true);
              }}
            >
              <Pencil className="h-4 w-4" />
              {t('notes.detail.edit')}
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 className="h-4 w-4" />
              {t('notes.detail.delete')}
            </Button>
          </div>
        )}
      </div>

      {isEditing ? (
        <Card>
          <CardContent className="p-5 sm:p-6">
            <h1 className="text-lg font-semibold text-[#0F172A] mb-5">
              {t('notes.detail.editTitle')}
            </h1>
            <NoteEditorForm
              mode="edit"
              initialNote={note}
              isSubmitting={updateMutation.isPending}
              submitError={editError}
              onSubmit={(payload) => updateMutation.mutate(payload)}
              onCancel={() => {
                setEditError('');
                setIsEditing(false);
              }}
            />
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="px-5 sm:px-8 pt-6 pb-5 border-b border-slate-100 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={CATEGORY_BADGE_TONES[category] || 'neutral'}>
                {t(`notes.categories.${category}`)}
              </Badge>
              {note.isPinned && (
                <Badge tone="indigo">
                  <Pin className="h-3 w-3 mr-1" />
                  {t('notes.pinnedBadge')}
                </Badge>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A] break-words">
              {note.title}
            </h1>

            {tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <Tag className="h-3.5 w-3.5 text-slate-400 mr-0.5 shrink-0" />
                {tags.map((tag) => (
                  <Link
                    key={tag}
                    to={`/notes?tag=${encodeURIComponent(tag)}`}
                    className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 hover:bg-[#EEF2FF] hover:text-[#4F46E5] text-xs font-medium transition-colors"
                  >
                    #{tag}
                  </Link>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 shrink-0" />
                {t('notes.detail.createdAt', {
                  date: formatDateTime(note.createdAt, currentLang),
                })}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 shrink-0" />
                {t('notes.detail.updatedAt', {
                  date: formatDateTime(note.updatedAt, currentLang),
                })}
              </span>
            </div>
          </div>

          <CardContent className="px-5 sm:px-8 py-6 min-w-0">
            <article
              className="note-prose text-[15px] sm:text-sm text-[#0F172A] break-words"
              dangerouslySetInnerHTML={{ __html: safeHtml }}
            />
          </CardContent>
        </Card>
      )}

      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-note-modal-title"
        >
          <button
            type="button"
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            aria-label={t('common.close')}
            onClick={() => {
              if (!deleteMutation.isPending) {
                setConfirmDelete(false);
              }
            }}
          />
          <div className="relative w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-[0_20px_40px_-12px_rgba(15,23,42,0.25)] p-5 sm:p-6 space-y-4">
            <div>
              <h2
                id="delete-note-modal-title"
                className="text-base font-semibold text-[#0F172A]"
              >
                {t('notes.deleteModal.title')}
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                {t('notes.deleteModal.description', { title: note.title })}
              </p>
            </div>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <Button
                variant="secondary"
                onClick={() => setConfirmDelete(false)}
                disabled={deleteMutation.isPending}
              >
                {t('notes.deleteModal.cancel')}
              </Button>
              <Button
                variant="danger"
                onClick={() => deleteMutation.mutate()}
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending
                  ? t('notes.deleteModal.deleting')
                  : t('notes.deleteModal.confirm')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
