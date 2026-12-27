import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiClient } from '../../api/client.js';
import {
  NOTE_CATEGORIES,
  normalizeTagList,
} from '../../utils/flashcards.js';
import { Button } from '../ui/index.js';
import { TagInput } from '../notes/TagInput.jsx';

export function FlashcardEditorModal({
  mode = 'create',
  initialCard = null,
  defaultNoteId = '',
  defaultCategory = 'OTHER',
  availableTags = [],
  isSubmitting = false,
  submitError = '',
  onSubmit,
  onClose,
}) {
  const { t } = useTranslation();

  const [question, setQuestion] = useState(initialCard?.question ?? '');
  const [answer, setAnswer] = useState(initialCard?.answer ?? '');
  const [category, setCategory] = useState(
    initialCard?.category ?? defaultCategory ?? 'OTHER',
  );
  const [tags, setTags] = useState(
    Array.isArray(initialCard?.tags) ? initialCard.tags : [],
  );
  const [noteId, setNoteId] = useState(
    initialCard?.noteId ?? defaultNoteId ?? '',
  );
  const [validationErrors, setValidationErrors] = useState({});

  const notesQuery = useQuery({
    queryKey: ['notes', 'picker'],
    queryFn: async () => {
      const response = await apiClient.get('/notes', {
        params: { page: 1, limit: 100, sortBy: 'updatedAt' },
      });
      return response.data?.data ?? [];
    },
  });

  const noteOptions = notesQuery.data ?? [];

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmedQuestion = question.trim();
    const trimmedAnswer = answer.trim();
    const errors = {};

    if (!trimmedQuestion) {
      errors.question = t('flashcards.form.questionRequired');
    }
    if (!trimmedAnswer) {
      errors.answer = t('flashcards.form.answerRequired');
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    setValidationErrors({});
    const payload = {
      question: trimmedQuestion,
      answer: trimmedAnswer,
      category,
      tags: normalizeTagList(tags),
    };

    if (mode === 'edit') {
      payload.noteId = noteId ? noteId : null;
    } else if (noteId) {
      payload.noteId = noteId;
    }

    onSubmit(payload);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="flashcard-editor-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-[1px]"
        aria-label={t('common.close')}
        onClick={() => {
          if (!isSubmitting) onClose();
        }}
      />
      <div className="relative w-full max-w-xl max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-[0_20px_40px_-12px_rgba(15,23,42,0.25)] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 mb-5">
          <h2
            id="flashcard-editor-title"
            className="text-lg font-semibold text-[#0F172A]"
          >
            {mode === 'edit'
              ? t('flashcards.form.editTitle')
              : t('flashcards.form.createTitle')}
          </h2>
          <button
            type="button"
            onClick={() => {
              if (!isSubmitting) onClose();
            }}
            aria-label={t('common.close')}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#0F172A] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {submitError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              {submitError}
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="flashcard-question"
              className="block text-sm font-medium text-[#0F172A]"
            >
              {t('flashcards.form.questionLabel')}
            </label>
            <textarea
              id="flashcard-question"
              rows={3}
              value={question}
              onChange={(e) => {
                setQuestion(e.target.value);
                if (validationErrors.question) {
                  setValidationErrors((prev) => ({ ...prev, question: '' }));
                }
              }}
              placeholder={t('flashcards.form.questionPlaceholder')}
              disabled={isSubmitting}
              className="block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#6366F1]/20 focus-visible:border-[#6366F1] disabled:bg-slate-50"
            />
            {validationErrors.question && (
              <p className="text-xs text-rose-600">
                {validationErrors.question}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="flashcard-answer"
              className="block text-sm font-medium text-[#0F172A]"
            >
              {t('flashcards.form.answerLabel')}
            </label>
            <textarea
              id="flashcard-answer"
              rows={4}
              value={answer}
              onChange={(e) => {
                setAnswer(e.target.value);
                if (validationErrors.answer) {
                  setValidationErrors((prev) => ({ ...prev, answer: '' }));
                }
              }}
              placeholder={t('flashcards.form.answerPlaceholder')}
              disabled={isSubmitting}
              className="block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#6366F1]/20 focus-visible:border-[#6366F1] disabled:bg-slate-50"
            />
            {validationErrors.answer && (
              <p className="text-xs text-rose-600">{validationErrors.answer}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="flashcard-category"
                className="block text-sm font-medium text-[#0F172A]"
              >
                {t('flashcards.form.categoryLabel')}
              </label>
              <select
                id="flashcard-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                disabled={isSubmitting}
                className="block w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-[#0F172A] shadow-xs focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#6366F1]/20 focus-visible:border-[#6366F1]"
              >
                {NOTE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {t(`notes.categories.${cat}`)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="flashcard-note"
                className="block text-sm font-medium text-[#0F172A]"
              >
                {t('flashcards.form.noteLabel')}
              </label>
              <div className="flex items-center gap-2">
                <select
                  id="flashcard-note"
                  value={noteId}
                  onChange={(e) => setNoteId(e.target.value)}
                  disabled={isSubmitting}
                  className="block flex-1 min-w-0 h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-[#0F172A] shadow-xs focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#6366F1]/20 focus-visible:border-[#6366F1]"
                >
                  <option value="">{t('flashcards.selectNote')}</option>
                  {noteOptions.map((note) => (
                    <option key={note.id} value={note.id}>
                      {note.title}
                    </option>
                  ))}
                  {noteId && !noteOptions.some((n) => n.id === noteId) && (
                    <option value={noteId}>
                      {initialCard?.note?.title || noteId}
                    </option>
                  )}
                </select>
                {noteId && (
                  <button
                    type="button"
                    onClick={() => setNoteId('')}
                    disabled={isSubmitting}
                    title={t('flashcards.removeNoteLink')}
                    aria-label={t('flashcards.removeNoteLink')}
                    className="h-10 w-10 shrink-0 inline-flex items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    <Link2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-[#0F172A]">
              {t('flashcards.form.tagsLabel')}
            </label>
            <TagInput
              tags={tags}
              onChange={setTags}
              suggestions={availableTags}
              disabled={isSubmitting}
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={isSubmitting}
            >
              {t('common.cancel')}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? t('flashcards.form.saving')
                : mode === 'edit'
                  ? t('flashcards.form.saveButton')
                  : t('flashcards.form.createButton')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
