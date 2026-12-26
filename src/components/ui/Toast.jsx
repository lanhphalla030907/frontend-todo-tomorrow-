import { useEffect } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function Toast({ message, onDismiss, duration = 3500 }) {
  const { t } = useTranslation();

  useEffect(() => {
    if (!message || !duration) return undefined;
    const timer = window.setTimeout(onDismiss, duration);
    return () => window.clearTimeout(timer);
  }, [message, duration, onDismiss]);

  if (!message) {
    return null;
  }

  return (
    <div
      className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-50 max-w-sm w-[calc(100%-2rem)] sm:w-auto"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-white px-4 py-3 shadow-lg shadow-slate-900/10">
        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
        <p className="text-sm font-medium text-[#0F172A] flex-1">{message}</p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label={t('common.close')}
          className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-[#0F172A] transition-colors cursor-pointer shrink-0"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
