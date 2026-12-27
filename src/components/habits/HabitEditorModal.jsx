import { useState } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  HABIT_CATEGORIES,
  HABIT_COLORS,
  HABIT_FREQUENCIES,
  HABIT_ICONS,
  TIME_HHMM_REGEX,
  WEEKDAY_VALUES,
  getPhnomPenhTodayString,
} from '../../utils/habits.js';
import { Button } from '../ui/index.js';
import { HabitIcon } from './HabitIcon.jsx';

export function HabitEditorModal({
  mode = 'create',
  initialHabit = null,
  isSubmitting = false,
  submitError = '',
  onSubmit,
  onClose,
}) {
  const { t } = useTranslation();

  const [title, setTitle] = useState(initialHabit?.title ?? '');
  const [description, setDescription] = useState(
    initialHabit?.description ?? '',
  );
  const [category, setCategory] = useState(initialHabit?.category ?? 'HEALTH');
  const [icon, setIcon] = useState(initialHabit?.icon ?? 'check');
  const [color, setColor] = useState(initialHabit?.color ?? HABIT_COLORS[0]);
  const [frequency, setFrequency] = useState(
    initialHabit?.frequency ?? 'DAILY',
  );
  const [scheduledDays, setScheduledDays] = useState(
    Array.isArray(initialHabit?.scheduledDays)
      ? initialHabit.scheduledDays
      : [],
  );
  const [startDate, setStartDate] = useState(
    initialHabit?.startDate ?? getPhnomPenhTodayString(),
  );
  const [reminderEnabled, setReminderEnabled] = useState(
    Boolean(initialHabit?.reminderEnabled),
  );
  const [reminderTime, setReminderTime] = useState(
    initialHabit?.reminderTime ?? '08:00',
  );
  const [errors, setErrors] = useState({});

  const toggleWeekday = (day) => {
    setScheduledDays((prev) =>
      prev.includes(day)
        ? prev.filter((d) => d !== day)
        : [...prev, day].sort((a, b) => a - b),
    );
    if (errors.scheduledDays) {
      setErrors((prev) => ({ ...prev, scheduledDays: '' }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    const trimmedTitle = title.trim();

    if (!trimmedTitle) {
      nextErrors.title = t('habits.form.titleRequired');
    }

    if (frequency === 'SELECTED_DAYS' && scheduledDays.length === 0) {
      nextErrors.scheduledDays = t('habits.form.weekdaysRequired');
    }

    if (reminderEnabled && !TIME_HHMM_REGEX.test(reminderTime)) {
      nextErrors.reminderTime = t('habits.form.invalidReminderTime');
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    const payload = {
      title: trimmedTitle,
      description: description.trim() || (mode === 'edit' ? null : undefined),
      category,
      icon,
      color,
      frequency,
      scheduledDays: frequency === 'DAILY' ? [] : scheduledDays,
      startDate,
      reminderEnabled,
      reminderTime: reminderEnabled
        ? reminderTime
        : mode === 'edit'
          ? null
          : undefined,
    };

    onSubmit(payload);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="habit-editor-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-[1px]"
        aria-label={t('common.close')}
        onClick={() => {
          if (!isSubmitting) onClose();
        }}
      />
      <div className="relative w-full max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-[0_20px_40px_-12px_rgba(15,23,42,0.25)] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 mb-5">
          <h2
            id="habit-editor-title"
            className="text-lg font-semibold text-[#0F172A]"
          >
            {mode === 'edit'
              ? t('habits.form.editTitle')
              : t('habits.form.createTitle')}
          </h2>
          <button
            type="button"
            onClick={() => {
              if (!isSubmitting) onClose();
            }}
            aria-label={t('common.close')}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#0F172A] cursor-pointer"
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
              htmlFor="habit-title"
              className="block text-sm font-medium text-[#0F172A]"
            >
              {t('habits.form.titleLabel')}
            </label>
            <input
              id="habit-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.title) setErrors((p) => ({ ...p, title: '' }));
              }}
              placeholder={t('habits.form.titlePlaceholder')}
              disabled={isSubmitting}
              className="block w-full h-10 rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#0F172A] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#6366F1]/20 focus-visible:border-[#6366F1]"
            />
            {errors.title && (
              <p className="text-xs text-rose-600">{errors.title}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="habit-description"
              className="block text-sm font-medium text-[#0F172A]"
            >
              {t('habits.form.descriptionLabel')}
            </label>
            <textarea
              id="habit-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('habits.form.descriptionPlaceholder')}
              disabled={isSubmitting}
              className="block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-[#0F172A] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#6366F1]/20 focus-visible:border-[#6366F1]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="habit-category"
                className="block text-sm font-medium text-[#0F172A]"
              >
                {t('habits.form.categoryLabel')}
              </label>
              <select
                id="habit-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                disabled={isSubmitting}
                className="block w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-[#0F172A] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#6366F1]/20 focus-visible:border-[#6366F1]"
              >
                {HABIT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {t(`habits.categories.${cat}`)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="habit-start-date"
                className="block text-sm font-medium text-[#0F172A]"
              >
                {t('habits.form.startDateLabel')}
              </label>
              <input
                id="habit-start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                disabled={isSubmitting}
                className="block w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-[#0F172A] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#6366F1]/20 focus-visible:border-[#6366F1]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-[#0F172A]">
              {t('habits.form.frequencyLabel')}
            </span>
            <div className="grid grid-cols-2 gap-2">
              {HABIT_FREQUENCIES.map((freq) => (
                <button
                  key={freq}
                  type="button"
                  onClick={() => {
                    setFrequency(freq);
                    if (freq === 'DAILY') setScheduledDays([]);
                    setErrors((p) => ({ ...p, scheduledDays: '' }));
                  }}
                  className={`h-10 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                    frequency === freq
                      ? 'border-[#6366F1] bg-[#EEF2FF] text-[#4F46E5]'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {t(`habits.frequencies.${freq}`)}
                </button>
              ))}
            </div>
          </div>

          {frequency === 'SELECTED_DAYS' && (
            <div className="space-y-1.5">
              <span className="block text-sm font-medium text-[#0F172A]">
                {t('habits.form.weekdaysLabel')}
              </span>
              <div className="grid grid-cols-7 gap-1.5">
                {WEEKDAY_VALUES.map((day) => {
                  const selected = scheduledDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleWeekday(day)}
                      aria-pressed={selected}
                      className={`h-9 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#6366F1] bg-[#6366F1] text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {t(`habits.weekdays.short.${day}`)}
                    </button>
                  );
                })}
              </div>
              {errors.scheduledDays && (
                <p className="text-xs text-rose-600">{errors.scheduledDays}</p>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <span className="block text-sm font-medium text-[#0F172A]">
                {t('habits.form.iconLabel')}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {HABIT_ICONS.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setIcon(name)}
                    aria-pressed={icon === name}
                    className={`h-9 w-9 rounded-lg border inline-flex items-center justify-center cursor-pointer transition-colors ${
                      icon === name
                        ? 'border-[#6366F1] bg-[#EEF2FF]'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <HabitIcon icon={name} color={color} className="h-4 w-4" />
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-sm font-medium text-[#0F172A]">
                {t('habits.form.colorLabel')}
              </span>
              <div className="flex flex-wrap gap-2 pt-1">
                {HABIT_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setColor(hex)}
                    aria-label={hex}
                    aria-pressed={color === hex}
                    style={{ backgroundColor: hex }}
                    className={`h-7 w-7 rounded-full cursor-pointer transition-transform ${
                      color === hex
                        ? 'ring-2 ring-offset-2 ring-slate-900 scale-110'
                        : 'hover:scale-105'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 space-y-3">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-sm font-medium text-[#0F172A]">
                {t('habits.form.reminderEnabledLabel')}
              </span>
              <input
                type="checkbox"
                checked={reminderEnabled}
                onChange={(e) => {
                  setReminderEnabled(e.target.checked);
                  setErrors((p) => ({ ...p, reminderTime: '' }));
                }}
                className="h-4 w-4 accent-[#6366F1]"
              />
            </label>
            {reminderEnabled && (
              <div className="space-y-1">
                <label
                  htmlFor="habit-reminder-time"
                  className="block text-xs font-medium text-slate-600"
                >
                  {t('habits.form.reminderTimeLabel')}
                </label>
                <input
                  id="habit-reminder-time"
                  type="time"
                  value={reminderTime}
                  onChange={(e) => {
                    setReminderTime(e.target.value);
                    setErrors((p) => ({ ...p, reminderTime: '' }));
                  }}
                  className="block w-full max-w-[160px] h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-[#0F172A]"
                />
                {errors.reminderTime && (
                  <p className="text-xs text-rose-600">{errors.reminderTime}</p>
                )}
              </div>
            )}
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
                ? t('habits.form.saving')
                : mode === 'edit'
                  ? t('habits.form.saveButton')
                  : t('habits.form.createButton')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
