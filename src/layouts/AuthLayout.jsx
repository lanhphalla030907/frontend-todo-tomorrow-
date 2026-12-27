import { Outlet } from 'react-router-dom';
import { CheckSquare } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from '../components/LanguageSwitcher.jsx';

export function AuthLayout() {
  const { t } = useTranslation();

  return (
    <div className="min-h-dvh bg-[#F8FAFC] flex flex-col justify-center items-center px-4 py-12 relative overflow-x-clip">
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
        <LanguageSwitcher variant="compact" />
      </div>

      <div className="flex items-center gap-2.5 mb-8">
        <div className="h-9 w-9 rounded-xl bg-[#6366F1] text-white flex items-center justify-center shadow-xs">
          <CheckSquare className="h-4 w-4" />
        </div>
        <span className="text-xl font-semibold tracking-tight text-[#0F172A]">
          {t('app.name')}
        </span>
      </div>

      <div className="w-full max-w-md">
        <Outlet />
      </div>

      <p className="mt-8 text-xs text-slate-400 text-center">
        {t('app.tagline')}
      </p>
    </div>
  );
}
