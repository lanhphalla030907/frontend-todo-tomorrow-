import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  MAX_TAG_LENGTH,
  MAX_TAGS_PER_NOTE,
  normalizeTagInput,
} from '../../utils/notes.js';

export function TagInput({ id, value = [], onChange }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState('');

  const addTag = (raw) => {
    const normalized = normalizeTagInput(raw);
    if (!normalized) return;
    if (value.includes(normalized) || value.length >= MAX_TAGS_PER_NOTE) {
      setDraft('');
      return;
    }
    onChange([...value, normalized]);
    setDraft('');
  };

  const removeTag = (tagToRemove) => {
    onChange(value.filter((tag) => tag !== tagToRemove));
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      addTag(draft);
    } else if (event.key === 'Backspace' && !draft && value.length > 0) {
      removeTag(value[value.length - 1]);
    }
  };

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-[#0F172A]">
        {t('notes.form.tagsLabel')}
      </label>

      <div className="flex flex-wrap items-center gap-1.5 min-h-10 p-2 rounded-xl bg-white border border-slate-200 focus-within:ring-4 focus-within:ring-[#6366F1]/15 focus-within:border-[#6366F1] transition-all">
        {value.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EEF2FF] text-[#4F46E5] border border-[#C7D2FE]/70 text-xs font-medium max-w-full"
          >
            <span className="truncate">#{tag}</span>
            <button
              type="button"
              onClick={() => removeTag(tag)}
              aria-label={t('notes.form.removeTag', { tag })}
              className="text-[#4F46E5]/70 hover:text-[#4F46E5] cursor-pointer shrink-0"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}

        <div className="flex items-center gap-1 flex-1 min-w-[140px]">
          <input
            id={id}
            type="text"
            value={draft}
            maxLength={MAX_TAG_LENGTH}
            disabled={value.length >= MAX_TAGS_PER_NOTE}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              value.length >= MAX_TAGS_PER_NOTE
                ? t('notes.form.tagsLimitReached')
                : t('notes.form.tagsPlaceholder')
            }
            className="w-full min-w-0 bg-transparent text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none py-0.5 px-1"
          />
          {draft.trim() && value.length < MAX_TAGS_PER_NOTE && (
            <button
              type="button"
              onClick={() => addTag(draft)}
              aria-label={t('notes.form.addTag')}
              className="h-6 w-6 rounded-lg bg-[#EEF2FF] text-[#4F46E5] hover:bg-[#E0E7FF] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <p className="text-xs text-slate-500">
        {t('notes.form.tagsHint', { max: MAX_TAGS_PER_NOTE })}
      </p>
    </div>
  );
}
