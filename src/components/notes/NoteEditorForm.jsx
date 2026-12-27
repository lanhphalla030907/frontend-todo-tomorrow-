import { useState } from 'react';
import { BookOpen, FileText, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, Input } from '../ui/index.js';
import {
  buildTemplateContent,
  getTemplateDefaultCategory,
  hasMeaningfulHtml,
  NOTE_CATEGORIES,
  normalizeNoteContentForEditor,
} from '../../utils/notes.js';
import { RichTextEditor } from './RichTextEditor.jsx';
import { TagInput } from './TagInput.jsx';

const TEMPLATES = [
  { key: 'blank', Icon: FileText },
  { key: 'learning', Icon: BookOpen },
  { key: 'meeting', Icon: Users },
];

export function NoteEditorForm({
  mode = 'create',
  initialNote = null,
  isSubmitting = false,
  submitError = '',
  onSubmit,
  onCancel,
}) {
  const { t } = useTranslation();
  const [template, setTemplate] = useState('blank');
  const [title, setTitle] = useState(initialNote?.title ?? '');
  const [category, setCategory] = useState(initialNote?.category ?? 'OTHER');
  const [tags, setTags] = useState(initialNote?.tags ?? []);
  const [content, setContent] = useState(
    initialNote ? normalizeNoteContentForEditor(initialNote.content) : '',
  );
  const [validationError, setValidationError] = useState('');

  const handleSelectTemplate = (templateKey) => {
    setTemplate(templateKey);
    setContent(buildTemplateContent(templateKey, t));
    setCategory(getTemplateDefaultCategory(templateKey));
    setValidationError('');
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setValidationError(t('notes.validation.titleRequired'));
      return;
    }
    if (!hasMeaningfulHtml(content)) {
      setValidationError(t('notes.validation.contentRequired'));
      return;
    }

    setValidationError('');
    onSubmit({
      title: trimmedTitle,
      content,
      category,
      tags,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {mode === 'create' && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-[#0F172A]">
            {t('notes.templates.label')}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {TEMPLATES.map(({ key, Icon }) => {
              const active = template === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelectTemplate(key)}
                  aria-pressed={active}
                  className={`flex items-start gap-2.5 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    active
                      ? 'bg-[#EEF2FF] border-[#6366F1] text-[#0F172A]'
                      : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                  }`}
                >
                  <div
                    className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                      active
                        ? 'bg-[#6366F1] text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">
                      {t(`notes.templates.${key}.title`)}
                    </p>
                    <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">
                      {t(`notes.templates.${key}.description`)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2 min-w-0">
          <Input
            id={mode === 'create' ? 'note-title' : 'edit-note-title'}
            label={t('notes.form.titleLabel')}
            placeholder={t('notes.form.titlePlaceholder')}
            required
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (validationError) setValidationError('');
            }}
          />
        </div>

        <div className="space-y-1.5 min-w-0">
          <label
            htmlFor={mode === 'create' ? 'note-category' : 'edit-note-category'}
            className="block text-sm font-medium text-[#0F172A]"
          >
            {t('notes.form.categoryLabel')}
          </label>
          <select
            id={mode === 'create' ? 'note-category' : 'edit-note-category'}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 hover:border-slate-300 text-base sm:text-sm text-[#0F172A] focus:outline-none focus:ring-4 focus:ring-[#6366F1]/15 focus:border-[#6366F1] cursor-pointer"
          >
            {NOTE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {t(`notes.categories.${cat}`)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <TagInput
        id={mode === 'create' ? 'note-tags' : 'edit-note-tags'}
        value={tags}
        onChange={setTags}
      />

      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-[#0F172A]">
          {t('notes.form.contentLabel')}
        </label>
        <RichTextEditor
          value={content}
          onChange={(html) => {
            setContent(html);
            if (validationError) setValidationError('');
          }}
          placeholder={t('notes.form.contentPlaceholder')}
        />
      </div>

      {(validationError || submitError) && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
          {validationError || submitError}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting
            ? t('notes.form.submitting')
            : mode === 'edit'
              ? t('notes.form.saveChanges')
              : t('notes.form.submit')}
        </Button>
        <Button variant="secondary" type="button" onClick={onCancel} disabled={isSubmitting}>
          {t('notes.form.cancel')}
        </Button>
      </div>
    </form>
  );
}
