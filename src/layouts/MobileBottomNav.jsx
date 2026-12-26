import { NavLink } from 'react-router-dom';
import {
  Bell,
  CalendarDays,
  CheckSquare,
  LayoutDashboard,
  NotebookPen,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

const NAV_ITEMS = [
  { labelKey: 'nav.overview', to: '/dashboard', Icon: LayoutDashboard },
  { labelKey: 'nav.tasks', to: '/tasks', Icon: CheckSquare },
  { labelKey: 'nav.calendar', to: '/calendar', Icon: CalendarDays },
  { labelKey: 'nav.notes', to: '/notes', Icon: NotebookPen },
  { labelKey: 'nav.notifications', to: '/notifications', Icon: Bell },
];

export function MobileBottomNav() {
  const { t } = useTranslation();

  return (
    <nav
      className="md:hidden fixed inset-x-0 bottom-0 z-50 border-t border-slate-200/80 bg-white/95 backdrop-blur-lg shadow-[0_-1px_12px_rgba(15,23,42,0.06)]"
      style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
      aria-label={t('nav.bottomNavLabel')}
    >
      <ul className="mx-auto flex max-w-md items-stretch justify-around px-1 pt-1.5">
        {NAV_ITEMS.map(({ labelKey, to, Icon }) => (
          <li key={to} className="flex-1 min-w-0">
            <NavLink
              to={to}
              className={({ isActive }) =>
                `group relative flex flex-col items-center justify-center gap-0.5 min-h-[54px] px-1 py-1.5 rounded-xl transition-colors duration-150 ${
                  isActive
                    ? 'text-[#6366F1]'
                    : 'text-slate-500 hover:text-slate-900 active:bg-slate-50'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {/* Active indicator pill behind icon only */}
                  <span
                    className={`relative flex items-center justify-center rounded-full transition-all duration-200 ${
                      isActive
                        ? 'bg-[#EEF2FF] px-3.5 py-1'
                        : 'px-3.5 py-1 group-active:bg-slate-100'
                    }`}
                  >
                    <Icon
                      className={`h-[22px] w-[22px] transition-transform duration-200 ${
                        isActive ? 'scale-100' : 'scale-95'
                      }`}
                      strokeWidth={isActive ? 2.25 : 2}
                    />
                  </span>
                  <span
                    className={`text-[11px] leading-snug tracking-tight max-w-full truncate py-0.5 transition-all duration-150 ${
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
      </ul>
    </nav>
  );
}