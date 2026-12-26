import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const LANGUAGES = [
  { code: 'en', flag: '🇺🇸', labelKey: 'language.english', fontClass: '' },
  { code: 'km', flag: '🇰🇭', labelKey: 'language.khmer', fontClass: 'font-km' },
];

function getActiveCode(language = 'en') {
  const base = String(language).toLowerCase().split('-')[0];
  return base === 'km' ? 'km' : 'en';
}

export function LanguageSwitcher({ variant = 'compact' }) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const activeCode = getActiveCode(i18n.resolvedLanguage || i18n.language);
  const activeLang = LANGUAGES.find((lang) => lang.code === activeCode) || LANGUAGES[0];

  useEffect(() => {
    if (!open) return undefined;

    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  function handleSelect(code) {
    i18n.changeLanguage(code);
    setOpen(false);
  }

  if (variant === 'segmented') {
    return (
      <div
        className="grid grid-cols-1 sm:grid-cols-2 gap-3"
        role="group"
        aria-label={t('language.switchAriaLabel')}
      >
        {LANGUAGES.map((lang) => {
          const isActive = lang.code === activeCode;
          return (
            <button
              key={lang.code}
              type="button"
              onClick={() => handleSelect(lang.code)}
              aria-pressed={isActive}
              className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-sm font-medium transition-all duration-150 cursor-pointer ${
                isActive
                  ? 'bg-[#EEF2FF] border-[#6366F1] text-[#4F46E5] shadow-xs'
                  : 'bg-white border-slate-200 text-[#0F172A] hover:bg-slate-50 hover:border-slate-300'
              } ${lang.fontClass}`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span className="text-base leading-none shrink-0" aria-hidden="true">
                  {lang.flag}
                </span>
                <span className="truncate py-0.5">{t(lang.labelKey)}</span>
              </span>
              {isActive && <Check className="h-4 w-4 shrink-0 text-[#6366F1]" />}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={t('language.switchAriaLabel')}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`h-9 px-2.5 sm:px-3 rounded-xl border border-slate-200/80 bg-white flex items-center gap-1.5 text-sm font-medium text-[#0F172A] hover:bg-slate-50 hover:border-slate-300 transition-colors cursor-pointer whitespace-nowrap ${activeLang.fontClass}`}
      >
        <span className="text-base leading-none shrink-0" aria-hidden="true">
          {activeLang.flag}
        </span>
        <span className="hidden sm:inline py-0.5">{t(activeLang.labelKey)}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-150 shrink-0 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t('language.switchAriaLabel')}
          className="absolute right-0 mt-2 w-44 rounded-xl bg-white border border-slate-200 shadow-lg shadow-slate-900/10 py-1.5 z-50"
        >
          {LANGUAGES.map((lang) => {
            const isActive = lang.code === activeCode;
            return (
              <button
                key={lang.code}
                type="button"
                role="option"
                aria-selected={isActive}
                onClick={() => handleSelect(lang.code)}
                className={`w-full px-3.5 py-2 flex items-center justify-between gap-2 text-sm transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#EEF2FF] text-[#4F46E5] font-medium'
                    : 'text-[#0F172A] hover:bg-slate-50'
                } ${lang.fontClass}`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span className="text-base leading-none shrink-0" aria-hidden="true">
                    {lang.flag}
                  </span>
                  <span className="truncate py-0.5">{t(lang.labelKey)}</span>
                </span>
                {isActive && <Check className="h-4 w-4 shrink-0 text-[#6366F1]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
