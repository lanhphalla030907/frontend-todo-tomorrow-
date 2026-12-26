import { CheckSquare } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function LoadingScreen() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center items-center px-4">
      <div className="flex items-center gap-2.5 mb-8">
        <div className="h-9 w-9 rounded-xl bg-[#6366F1] text-white flex items-center justify-center shadow-xs">
          <CheckSquare className="h-4 w-4" />
        </div>
        <span className="text-xl font-semibold tracking-tight text-[#0F172A]">
          {t('app.name')}
        </span>
      </div>

      <div className="flex flex-col items-center gap-3">
        <div
          className="w-12 h-12 rounded-full border-4 border-[#6366F1]/30 border-t-[#6366F1] animate-spin"
          role="status"
          aria-label={t('app.loading')}
        />
        <p className="text-sm text-slate-500">{t('app.verifyingSession')}</p>
      </div>
    </div>
  );
}
