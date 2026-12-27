import { useEffect } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button.jsx';

export function CompleteTaskModal({
  task,
  isSubmitting = false,
  onCancel,
  onConfirm,
}) {
  const { t } = useTranslation();

  useEffect(() => {
    if (!task) return undefined;

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !isSubmitting) {
        onCancel();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [task, isSubmitting, onCancel]);

  if (!task) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="complete-task-modal-title"
      aria-describedby="complete-task-modal-description"
    >
      <button
        type="button"
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-[1px]"
        aria-label={t('common.close')}
        onClick={() => {
          if (!isSubmitting) {
            onCancel();
          }
        }}
      />

      <div className="relative w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-[0_20px_40px_-12px_rgba(15,23,42,0.25)] p-5 sm:p-6 space-y-5">
        <div className="flex items-start gap-3.5">
          <div className="h-10 w-10 rounded-xl bg-[#EEF2FF] text-[#6366F1] flex items-center justify-center shrink-0">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2
              id="complete-task-modal-title"
              className="text-base font-semibold text-[#0F172A]"
            >
              {t('tasks.completeModal.title')}
            </h2>
            <p
              id="complete-task-modal-description"
              className="mt-1.5 text-sm text-slate-600 leading-relaxed break-words"
            >
              {t('tasks.completeModal.description', { title: task.title })}
            </p>
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <Button
            variant="secondary"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            {t('tasks.completeModal.cancel')}
          </Button>
          <Button
            onClick={onConfirm}
            disabled={isSubmitting}
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isSubmitting
              ? t('tasks.completeModal.submitting')
              : t('tasks.completeModal.confirm')}
          </Button>
        </div>
      </div>
    </div>
  );
}
