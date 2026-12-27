import { useTranslation } from 'react-i18next';
import { Badge } from '../ui/index.js';

export function PreviewFrame({ children, className = '', bodyClassName = 'p-4 sm:p-5 space-y-4' }) {
  const { t } = useTranslation();

  return (
    <div className="relative rounded-2xl border border-slate-200/90 bg-white shadow-[0_20px_50px_-15px_rgba(15,23,42,0.12)] overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-[#F8FAFC] border-b border-slate-200/80">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
        </div>
        <span className="text-[11px] font-medium text-slate-500 truncate">
          {t('landing.preview.windowTitle')}
        </span>
        <Badge tone="indigo" className="shrink-0 text-[10px] px-2 py-0">
          {t('landing.preview.demoBadge')}
        </Badge>
      </div>
      <div className={bodyClassName}>{children}</div>
    </div>
  );
}
