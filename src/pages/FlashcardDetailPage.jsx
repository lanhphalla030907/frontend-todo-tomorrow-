import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  Link2,
  Pencil,
  Tag,
  Trash2,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiClient } from '../api/client.js';
import { formatDateTime, formatNumber } from '../utils/formatters.js';
import {
  CATEGORY_BADGE_TONES,
  RATING_BADGE_TONES,
  STATE_BADGE_TONES,
} from '../utils/flashcards.js';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
} from '../components/ui/index.js';
import { FlashcardEditorModal } from '../components/flashcards/FlashcardEditorModal.jsx';

export function FlashcardDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t, i18n } = useTranslation();
  const currentLang = i18n.resolvedLanguage || i18n.language;

  const [isEditing, setIsEditing] = useState(false);
  const [editError, setEditError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [historyPage, setHistoryPage] = useState(1);

  const cardQuery = useQuery({
    queryKey: ['flashcards', 'detail', id],
    queryFn: async () => {
      const response = await apiClient.get(`/flashcards/${id}`);
      return response.data?.data;
    },
    enabled: Boolean(id),
  });

  const historyQuery = useQuery({
    queryKey: ['flashcards', 'history', id, historyPage],
    queryFn: async () => {
      const response = await apiClient.get(`/flashcards/${id}/history`, {
        params: { page: historyPage, limit: 10 },
      });
      return response.data;
    },
    enabled: Boolean(id),
  });

  const tagsQuery = useQuery({
    queryKey: ['flashcards', 'tags'],
    queryFn: async () => {
      const response = await apiClient.get('/flashcards/tags');
      return response.data?.data ?? [];
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (payload) => apiClient.patch(`/flashcards/${id}`, payload),
    onSuccess: (response) => {
      const updated = response?.data?.data;
      if (updated) {
        queryClient.setQueryData(['flashcards', 'detail', id], updated);
      }
      queryClient.invalidateQueries({ queryKey: ['flashcards'] });
      setEditError('');
      setIsEditing(false);
    },
    onError: (err) => {
      const msg = err?.response?.data?.message;
      setEditError(
        Array.isArray(msg) ? msg.join(', ') : msg || t('flashcards.form.saveError'),
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => apiClient.delete(`/flashcards/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['flashcards'] });
      queryClient.removeQueries({ queryKey: ['flashcards', 'detail', id] });
      navigate('/flashcards', { replace: true });
    },
  });

  if (cardQuery.isLoading) {
    return (
      <div className="max-w-3xl space-y-4">
        <div className="h-5 w-32 rounded-lg bg-slate-200/70 animate-pulse" />
        <Card>
          <CardContent className="p-6 space-y-4">
            <div className="h-7 w-2/3 rounded-lg bg-slate-200/70 animate-pulse" />
            <div className="h-24 w-full rounded-xl bg-slate-100 animate-pulse" />
          </CardContent>
        </Card>
      </div>
    );
  }

  const card = cardQuery.data;

  if (cardQuery.isError || !card) {
    return (
      <div className="max-w-3xl space-y-4">
        <Link
          to="/flashcards"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0F172A]"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('flashcards.detail.backToList')}
        </Link>
        <Card className="border-rose-200 bg-rose-50/40">
          <CardContent className="py-10 flex flex-col items-center text-center gap-3">
            <AlertCircle className="h-8 w-8 text-rose-500" />
            <h1 className="text-lg font-semibold text-[#0F172A]">
              {t('flashcards.detail.notFoundTitle')}
            </h1>
            <p className="text-sm text-slate-600 max-w-md">
              {t('flashcards.detail.notFoundDescription')}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const tags = Array.isArray(card.tags) ? card.tags : [];
  const metaRows = [
    {
      label: t('flashcards.detail.state'),
      value: t(`flashcards.states.${card.state}`),
    },
    {
      label: t('flashcards.detail.nextDue'),
      value: formatDateTime(card.dueAt, currentLang),
    },
    {
      label: t('flashcards.detail.easeFactor'),
      value: Number(card.easeFactor ?? 2.5).toFixed(2),
    },
    {
      label: t('flashcards.detail.interval'),
      value: t('flashcards.detail.intervalValue', {
        count: card.intervalDays ?? 0,
      }),
    },
    {
      label: t('flashcards.detail.repetitions'),
      value: formatNumber(card.repetitions ?? 0, currentLang),
    },
    {
      label: t('flashcards.detail.lapses'),
      value: formatNumber(card.lapses ?? 0, currentLang),
    },
    {
      label: t('flashcards.detail.lastReviewed'),
      value: card.lastReviewedAt
        ? formatDateTime(card.lastReviewedAt, currentLang)
        : t('flashcards.detail.never'),
    },
  ];

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/flashcards"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0F172A]"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('flashcards.detail.backToList')}
        </Link>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setEditError('');
              setIsEditing(true);
            }}
          >
            <Pencil className="h-4 w-4" />
            {t('flashcards.editCard')}
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 className="h-4 w-4" />
            {t('flashcards.deleteCard')}
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-6 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={STATE_BADGE_TONES[card.state] || 'neutral'}>
              {t(`flashcards.states.${card.state}`)}
            </Badge>
            <Badge tone={CATEGORY_BADGE_TONES[card.category] || 'neutral'}>
              {t(`notes.categories.${card.category}`)}
            </Badge>
            {card.note && (
              <Link
                to={`/notes/${card.note.id}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EEF2FF] text-[#4F46E5] text-xs font-medium hover:underline"
              >
                <Link2 className="h-3 w-3" />
                {card.note.title}
              </Link>
            )}
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {t('flashcards.detail.questionLabel')}
            </p>
            <h1 className="mt-1.5 text-xl sm:text-2xl font-semibold text-[#0F172A] whitespace-pre-wrap break-words">
              {card.question}
            </h1>
          </div>

          <div className="border-t border-slate-100 pt-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {t('flashcards.detail.answerLabel')}
            </p>
            <p className="mt-1.5 text-sm sm:text-base text-slate-700 whitespace-pre-wrap break-words leading-relaxed">
              {card.answer}
            </p>
          </div>

          {tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <Tag className="h-3.5 w-3.5 text-slate-400" />
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-medium"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-sm font-semibold text-[#0F172A]">
            {t('flashcards.detail.metadataTitle')}
          </h2>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {metaRows.map((row) => (
              <div key={row.label}>
                <dt className="text-xs text-slate-500">{row.label}</dt>
                <dd className="mt-0.5 text-sm font-medium text-[#0F172A]">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-sm font-semibold text-[#0F172A]">
            {t('flashcards.detail.reviewHistoryTitle')}
          </h2>
        </CardHeader>
        <CardContent className="space-y-4">
          {historyQuery.isLoading ? (
            <div className="space-y-2.5">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-12 rounded-xl bg-slate-100 animate-pulse"
                />
              ))}
            </div>
          ) : historyQuery.isError ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{t('flashcards.detail.reviewHistoryError')}</span>
            </div>
          ) : (historyQuery.data?.data ?? []).length === 0 ? (
            <p className="text-sm text-slate-500">
              {t('flashcards.detail.reviewHistoryEmpty')}
            </p>
          ) : (
            <>
              <ul className="divide-y divide-slate-100 -mx-5 sm:-mx-6">
                {(historyQuery.data?.data ?? []).map((entry) => (
                  <li
                    key={entry.id}
                    className="px-5 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <Badge
                        tone={RATING_BADGE_TONES[entry.rating] || 'neutral'}
                      >
                        {t(`flashcards.ratings.${entry.rating}`)}
                      </Badge>
                      <span className="text-xs font-medium text-[#0F172A]">
                        {t(`flashcards.states.${entry.previousState}`)} →{' '}
                        {t(`flashcards.states.${entry.nextState}`)}
                      </span>
                      <span className="text-xs text-slate-500">
                        {t('flashcards.detail.historyInterval', {
                          from: formatNumber(entry.previousInterval, currentLang),
                          to: formatNumber(entry.nextInterval, currentLang),
                        })}
                      </span>
                      <span className="text-xs text-slate-500">
                        {t('flashcards.detail.historyEase', {
                          from: Number(entry.previousEase).toFixed(2),
                          to: Number(entry.nextEase).toFixed(2),
                        })}
                      </span>
                    </div>
                    <span className="text-xs text-slate-400 shrink-0">
                      {formatDateTime(entry.reviewedAt, currentLang)}
                    </span>
                  </li>
                ))}
              </ul>

              {(historyQuery.data?.pagination?.totalPages ?? 0) > 1 && (
                <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                    disabled={historyPage <= 1}
                  >
                    {t('flashcards.previousPage')}
                  </Button>
                  <span className="text-xs text-slate-500">
                    {t('flashcards.pageIndicator', {
                      page: formatNumber(historyPage, currentLang),
                      totalPages: formatNumber(
                        historyQuery.data.pagination.totalPages,
                        currentLang,
                      ),
                    })}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setHistoryPage((p) =>
                        Math.min(historyQuery.data.pagination.totalPages, p + 1),
                      )
                    }
                    disabled={
                      historyPage >= historyQuery.data.pagination.totalPages
                    }
                  >
                    {t('flashcards.nextPage')}
                  </Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {isEditing && (
        <FlashcardEditorModal
          mode="edit"
          initialCard={card}
          availableTags={tagsQuery.data ?? []}
          isSubmitting={updateMutation.isPending}
          submitError={editError}
          onClose={() => {
            setEditError('');
            setIsEditing(false);
          }}
          onSubmit={(payload) => updateMutation.mutate(payload)}
        />
      )}

      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <button
            type="button"
            className="absolute inset-0 bg-slate-900/40"
            aria-label={t('common.close')}
            onClick={() => {
              if (!deleteMutation.isPending) setConfirmDelete(false);
            }}
          />
          <div className="relative w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-xl">
            <h2 className="text-base font-semibold text-[#0F172A]">
              {t('flashcards.deleteModal.title')}
            </h2>
            <p className="text-sm text-slate-600">
              {t('flashcards.deleteModal.description')}
            </p>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <Button
                variant="secondary"
                onClick={() => setConfirmDelete(false)}
                disabled={deleteMutation.isPending}
              >
                {t('flashcards.deleteModal.cancel')}
              </Button>
              <Button
                variant="danger"
                onClick={() => deleteMutation.mutate()}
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
