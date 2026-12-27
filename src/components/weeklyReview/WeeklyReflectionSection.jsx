import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  NotebookPen,
  Pencil,
  Star,
  Trash2,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  deleteWeeklyReflection,
  getWeeklyReflection,
  upsertWeeklyReflection,
  weeklyReviewKeys,
} from '../../api/weeklyReview.js';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  Textarea,
} from '../ui/index.js';

const MAX_REFLECTION_FIELD_LENGTH = 2000;
const RATING_VALUES = [1, 2, 3, 4, 5];
const FIELDS = [
  { key: 'wins', labelKey: 'wins', placeholderKey: 'winsPlaceholder' },
  {
    key: 'challenges',
    labelKey: 'challenges',
    placeholderKey: 'challengesPlaceholder',
  },
  {
    key: 'lessonsLearned',
    labelKey: 'lessonsLearned',
    placeholderKey: 'lessonsLearnedPlaceholder',
  },
  {
    key: 'improvements',
    labelKey: 'improvements',
    placeholderKey: 'improvementsPlaceholder',
  },
];

const EMPTY_FORM = {
  wins: '',
  challenges: '',
  lessonsLearned: '',
  improvements: '',
  weeklyRating: null,
};

function toFormState(reflection) {
  if (!reflection) return { ...EMPTY_FORM };
  return {
    wins: reflection.wins ?? '',
    challenges: reflection.challenges ?? '',
    lessonsLearned: reflection.lessonsLearned ?? '',
    improvements: reflection.improvements ?? '',
    weeklyRating:
      typeof reflection.weeklyRating === 'number' ? reflection.weeklyRating : null,
  };
}

export function WeeklyReflectionSection({ weekStart }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const tr = (key, options) => t(`weeklyReview.reflection.${key}`, options);

  const [form, setForm] = useState(() => ({ ...EMPTY_FORM }));
  const [isEditing, setIsEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [actionError, setActionError] = useState('');

  const reflectionQuery = useQuery({
    queryKey: weeklyReviewKeys.reflection(weekStart),
    queryFn: () => getWeeklyReflection(weekStart),
  });
  const reflection = reflectionQuery.data ?? null;

  useEffect(() => {
    if (reflectionQuery.isSuccess) {
      setForm(toFormState(reflectionQuery.data));
    }
  }, [reflectionQuery.isSuccess, reflectionQuery.data]);

  const saveMutation = useMutation({
    mutationFn: (payload) => upsertWeeklyReflection(weekStart, payload),
    onSuccess: (response) => {
      const saved = response?.data ?? null;
      queryClient.setQueryData(weeklyReviewKeys.reflection(weekStart), saved);
      setForm(toFormState(saved));
      setIsEditing(false);
      setSuccessMessage(tr('saveSuccess'));
      setActionError('');
    },
    onError: (error) => {
      const serverMessage = error?.response?.data?.message;
      setActionError(
        typeof serverMessage === 'string' && serverMessage
          ? serverMessage
          : tr('saveError'),
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteWeeklyReflection(weekStart),
    onSuccess: () => {
      queryClient.setQueryData(weeklyReviewKeys.reflection(weekStart), null);
      setForm({ ...EMPTY_FORM });
      setIsEditing(false);
      setConfirmingDelete(false);
      setSuccessMessage(tr('deleteSuccess'));
      setActionError('');
    },
    onError: (error) => {
      const serverMessage = error?.response?.data?.message;
      setActionError(
        typeof serverMessage === 'string' && serverMessage
          ? serverMessage
          : tr('deleteError'),
      );
    },
  });

  const startEditing = () => {
    setForm(toFormState(reflection));
    setIsEditing(true);
    setConfirmingDelete(false);
    setSuccessMessage('');
    setActionError('');
  };

  const cancelEditing = () => {
    setForm(toFormState(reflection));
    setIsEditing(false);
    setActionError('');
  };

  const handleSave = (event) => {
    event.preventDefault();
    setSuccessMessage('');
    setActionError('');
    saveMutation.mutate(form);
  };

  const handleConfirmDelete = () => {
    setSuccessMessage('');
    setActionError('');
    deleteMutation.mutate();
  };

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <Card>
      <CardHeader className="flex-col items-start sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <NotebookPen className="h-4 w-4 shrink-0 text-[#6366F1]" />
            <h2 className="text-sm font-semibold text-[#0F172A]">
              {tr('title')}
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">{tr('subtitle')}</p>
        </div>
        {reflection && !isEditing && !confirmingDelete && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button type="button" variant="secondary" size="sm" onClick={startEditing}>
              <Pencil className="h-3.5 w-3.5" />
              {tr('edit')}
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={() => {
                setConfirmingDelete(true);
                setSuccessMessage('');
                setActionError('');
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
              {tr('delete')}
            </Button>
          </div>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        {successMessage && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {actionError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {reflectionQuery.isPending ? (
          <div className="space-y-4" aria-busy="true">
            <span className="sr-only">{tr('loading')}</span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-28 rounded-xl bg-slate-200/70 animate-pulse"
                />
              ))}
            </div>
          </div>
        ) : reflectionQuery.isError ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50/50 px-3.5 py-3 text-sm text-rose-700">
            <span className="inline-flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {tr('loadError')}
            </span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => reflectionQuery.refetch()}
            >
              {t('weeklyReview.retry')}
            </Button>
          </div>
        ) : confirmingDelete && reflection ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-4 space-y-3">
            <div>
              <p className="text-sm font-semibold text-[#0F172A]">
                {tr('deleteConfirmTitle')}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                {tr('deleteConfirmDescription')}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="danger"
                size="sm"
                disabled={deleteMutation.isPending}
                onClick={handleConfirmDelete}
              >
                {deleteMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                {deleteMutation.isPending ? tr('deleting') : tr('confirmDelete')}
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={deleteMutation.isPending}
                onClick={() => setConfirmingDelete(false)}
              >
                {tr('cancel')}
              </Button>
            </div>
          </div>
        ) : isEditing ? (
          <form onSubmit={handleSave} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {FIELDS.map(({ key, labelKey, placeholderKey }) => {
                const fieldId = `reflection-${key}`;
                const value = form[key];
                return (
                  <div key={key} className="space-y-1.5">
                    <Textarea
                      id={fieldId}
                      label={tr(labelKey)}
                      placeholder={tr(placeholderKey)}
                      rows={4}
                      maxLength={MAX_REFLECTION_FIELD_LENGTH}
                      value={value}
                      onChange={(event) => updateField(key, event.target.value)}
                    />
                    <p className="text-[11px] text-slate-400 text-right">
                      {tr('characters', {
                        count: value.length,
                        max: MAX_REFLECTION_FIELD_LENGTH,
                      })}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-[#0F172A]">
                {tr('weeklyRating')}
              </p>
              <div
                role="group"
                aria-label={tr('weeklyRating')}
                className="flex flex-wrap items-center gap-2"
              >
                {RATING_VALUES.map((value) => {
                  const isSelected = form.weeklyRating === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={isSelected}
                      aria-label={tr('ratingOption', { count: value })}
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          weeklyRating: prev.weeklyRating === value ? null : value,
                        }))
                      }
                      className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-[#6366F1] bg-indigo-50 text-[#4F46E5]'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Star
                        className={`h-4 w-4 ${
                          form.weeklyRating !== null && value <= form.weeklyRating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300'
                        }`}
                      />
                      <span>{value}</span>
                    </button>
                  );
                })}
                {form.weeklyRating !== null && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, weeklyRating: null }))
                    }
                  >
                    {tr('ratingClear')}
                  </Button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={saveMutation.isPending}
                onClick={cancelEditing}
              >
                {tr('cancel')}
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={saveMutation.isPending}
              >
                {saveMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : null}
                {saveMutation.isPending ? tr('saving') : tr('save')}
              </Button>
            </div>
          </form>
        ) : reflection ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {FIELDS.map(({ key, labelKey }) => (
                <div
                  key={key}
                  className="rounded-xl bg-slate-50 border border-slate-100 p-3.5"
                >
                  <p className="text-xs font-medium text-slate-500">
                    {tr(labelKey)}
                  </p>
                  <p className="mt-1.5 text-sm text-[#0F172A] whitespace-pre-wrap break-words">
                    {form[key] || '—'}
                  </p>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500">{tr('weeklyRating')}:</span>
              {form.weeklyRating !== null ? (
                <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {form.weeklyRating}
                </span>
              ) : (
                <span className="text-slate-400">{tr('notRated')}</span>
              )}
            </div>
          </div>
        ) : (
          <EmptyState
            icon={NotebookPen}
            title={tr('emptyTitle')}
            description={tr('emptyDescription')}
            action={
              <Button type="button" size="sm" onClick={startEditing}>
                {tr('start')}
              </Button>
            }
          />
        )}
      </CardContent>
    </Card>
  );
}
