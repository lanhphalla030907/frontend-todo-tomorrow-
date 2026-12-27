import { useCallback, useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  CalendarDays,
  CalendarRange,
  CheckSquare,
  ChevronRight,
  Ellipsis,
  Flame,
  Layers,
  LayoutDashboard,
  NotebookPen,
  Settings,
  Timer,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

const PRIMARY_ITEMS = [
  { labelKey: 'nav.home', to: '/dashboard', Icon: LayoutDashboard },
  { labelKey: 'nav.tasks', to: '/tasks', Icon: CheckSquare },
  { labelKey: 'nav.focus', to: '/focus', Icon: Timer },
  { labelKey: 'nav.habits', to: '/habits', Icon: Flame },
];

const MORE_GROUPS = [
  {
    labelKey: 'nav.groupOrganize',
    items: [
      { labelKey: 'nav.notes', to: '/notes', Icon: NotebookPen },
      { labelKey: 'nav.calendar', to: '/calendar', Icon: CalendarDays },
    ],
  },
  {
    labelKey: 'nav.groupLearn',
    items: [
      { labelKey: 'nav.flashcards', to: '/flashcards', Icon: Layers },
      { labelKey: 'nav.weeklyReview', to: '/weekly-review', Icon: CalendarRange },
    ],
  },
  {
    labelKey: 'nav.groupPreferences',
    items: [{ labelKey: 'nav.settings', to: '/settings', Icon: Settings }],
  },
];

const MORE_PATHS = MORE_GROUPS.flatMap((group) => group.items.map((item) => item.to));

function isMorePath(pathname) {
  return MORE_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

export function MobileBottomNav() {
  const { t } = useTranslation();
  const location = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreButtonRef = useRef(null);
  const sheetRef = useRef(null);
  const closeButtonRef = useRef(null);
  const restoreFocusRef = useRef(false);
  const moreActive = isMorePath(location.pathname);

  const closeSheet = useCallback((restoreFocus = false) => {
    restoreFocusRef.current = restoreFocus;
    setMoreOpen(false);
  }, []);

  // Close the sheet whenever the active route changes (e.g. selecting a destination).
  useEffect(() => {
    setMoreOpen(false);
    restoreFocusRef.current = false;
  }, [location.pathname]);

  useEffect(() => {
    if (!moreOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeSheet(true);
        return;
      }

      if (event.key !== 'Tab') return;
      const focusables = sheetRef.current?.querySelectorAll(
        'a[href], button:not([disabled])',
      );
      if (!focusables || focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    function handlePointerDown(event) {
      if (
        sheetRef.current &&
        !sheetRef.current.contains(event.target) &&
        !moreButtonRef.current?.contains(event.target)
      ) {
        closeSheet(true);
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [moreOpen, closeSheet]);

  useEffect(() => {
    if (!moreOpen && restoreFocusRef.current) {
      restoreFocusRef.current = false;
      moreButtonRef.current?.focus();
    }
  }, [moreOpen]);

  return (
    <>
      <nav
        className="md:hidden fixed inset-x-0 bottom-0 z-50 border-t border-slate-200/80 bg-white/95 backdrop-blur-lg shadow-[0_-1px_12px_rgba(15,23,42,0.06)]"
        style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
        aria-label={t('nav.bottomNavLabel')}
      >
        <ul className="mx-auto flex max-w-md items-stretch justify-around px-1 pt-1.5">
          {PRIMARY_ITEMS.map(({ labelKey, to, Icon }) => (
            <li key={to} className="flex-1 min-w-0">
              <NavLink
                to={to}
                className={({ isActive }) =>
                  `group relative flex flex-col items-center justify-center gap-0.5 min-h-[58px] px-0.5 py-1.5 rounded-xl transition-colors duration-150 ${
                    isActive
                      ? 'text-[#6366F1]'
                      : 'text-slate-500 hover:text-slate-900 active:bg-slate-50'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={`relative flex items-center justify-center rounded-full transition-all duration-200 ${
                        isActive
                          ? 'bg-[#EEF2FF] px-3 py-1'
                          : 'px-3 py-1 group-active:bg-slate-100'
                      }`}
                    >
                      <Icon
                        className={`h-[22px] w-[22px] transition-transform duration-200 ${
                          isActive ? 'scale-100' : 'scale-95'
                        }`}
                        strokeWidth={isActive ? 2.25 : 2}
                        aria-hidden="true"
                      />
                    </span>
                    <span
                      className={`text-xs leading-tight text-center break-words max-w-full transition-all duration-150 ${
                        isActive ? 'font-semibold' : 'font-medium'
                      }`}
                    >
                      {t(labelKey)}
                    </span>
                  </>
                )}
              </NavLink>
            </li>
          ))}

          <li className="flex-1 min-w-0">
            <button
              ref={moreButtonRef}
              type="button"
              onClick={() => (moreOpen ? closeSheet(true) : setMoreOpen(true))}
              aria-expanded={moreOpen}
              aria-haspopup="dialog"
              aria-controls={moreOpen ? 'mobile-more-sheet' : undefined}
              aria-current={moreActive ? 'page' : undefined}
              className={`group relative w-full flex flex-col items-center justify-center gap-0.5 min-h-[58px] px-0.5 py-1.5 rounded-xl transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]/40 ${
                moreActive || moreOpen
                  ? 'text-[#6366F1]'
                  : 'text-slate-500 hover:text-slate-900 active:bg-slate-50'
              }`}
            >
              <span
                className={`relative flex items-center justify-center rounded-full transition-all duration-200 ${
                  moreActive || moreOpen
                    ? 'bg-[#EEF2FF] px-3 py-1'
                    : 'px-3 py-1 group-active:bg-slate-100'
                }`}
              >
                <Ellipsis
                  className={`h-[22px] w-[22px] transition-transform duration-200 ${
                    moreActive || moreOpen ? 'scale-100' : 'scale-95'
                  }`}
                  strokeWidth={moreActive || moreOpen ? 2.25 : 2}
                  aria-hidden="true"
                />
              </span>
              <span
                className={`text-xs leading-tight text-center break-words max-w-full ${
                  moreActive || moreOpen ? 'font-semibold' : 'font-medium'
                }`}
              >
                {t('nav.more')}
              </span>
            </button>
          </li>
        </ul>
      </nav>

      {moreOpen && (
        <div className="md:hidden">
          <div
            className="animate-backdrop-in fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-[2px]"
            aria-hidden="true"
            onClick={() => closeSheet(true)}
          />

          <div
            id="mobile-more-sheet"
            ref={sheetRef}
            role="dialog"
            aria-modal="true"
            aria-label={t('nav.moreSheetTitle')}
            className="animate-sheet-up fixed inset-x-0 bottom-0 z-50 rounded-t-3xl border-t border-slate-200/90 bg-white shadow-[0_-16px_48px_-12px_rgba(15,23,42,0.22)]"
            style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
          >
            <div className="mx-auto max-w-md px-4 pt-2.5 pb-2">
              <div
                className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-200"
                aria-hidden="true"
              />

              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="min-w-0">
                  <h2 className="text-base font-semibold tracking-tight text-[#0F172A]">
                    {t('nav.moreSheetTitle')}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {t('nav.moreSheetSubtitle')}
                  </p>
                </div>
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={() => closeSheet(true)}
                  aria-label={t('nav.moreClose')}
                  className="h-9 w-9 rounded-xl border border-slate-200/80 bg-white text-slate-500 hover:bg-slate-50 hover:text-[#0F172A] flex items-center justify-center shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]/40"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="space-y-4 max-h-[65dvh] overflow-y-auto">
                {MORE_GROUPS.map(({ labelKey, items }) => (
                  <div key={labelKey}>
                    <p className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      {t(labelKey)}
                    </p>
                    <div className="space-y-1">
                      {items.map(({ labelKey: itemLabelKey, to, Icon }) => (
                        <NavLink
                          key={to}
                          to={to}
                          onClick={() => closeSheet(false)}
                          className={({ isActive }) =>
                            `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]/40 ${
                              isActive
                                ? 'bg-[#EEF2FF] text-[#4F46E5]'
                                : 'text-[#0F172A] hover:bg-slate-50'
                            }`
                          }
                        >
                          {({ isActive }) => (
                            <>
                              <span
                                className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                                  isActive
                                    ? 'bg-[#6366F1] text-white'
                                    : 'bg-[#F8FAFC] text-slate-600 border border-slate-200/80'
                                }`}
                              >
                                <Icon className="h-4 w-4" aria-hidden="true" />
                              </span>
                              <span className="min-w-0 flex-1 truncate py-0.5">
                                {t(itemLabelKey)}
                              </span>
                              <ChevronRight
                                className={`h-4 w-4 shrink-0 ${
                                  isActive ? 'text-[#6366F1]' : 'text-slate-300'
                                }`}
                                aria-hidden="true"
                              />
                            </>
                          )}
                        </NavLink>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
