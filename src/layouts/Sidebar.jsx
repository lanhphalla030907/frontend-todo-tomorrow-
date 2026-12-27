import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Calendar,
  CalendarRange,
  CheckSquare,
  Flame,
  Layers,
  LayoutDashboard,
  NotebookPen,
  Settings,
  Timer,
  Users,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useOptionalAuth } from '../context/AuthContext.jsx';
import { APP_TIMEZONE } from '../utils/formatters.js';

const ADMIN_NAV_ITEMS = [
  { labelKey: 'nav.adminDashboard', to: '/admin', icon: BarChart3, end: true },
  { labelKey: 'nav.userManagement', to: '/admin/users', icon: Users, end: false },
];

const NAV_ITEMS = [
  { labelKey: 'nav.dashboard', to: '/dashboard', icon: LayoutDashboard },
  { labelKey: 'nav.tasks', to: '/tasks', icon: CheckSquare },
  { labelKey: 'nav.calendar', to: '/calendar', icon: Calendar },
  { labelKey: 'nav.notes', to: '/notes', icon: NotebookPen },
  { labelKey: 'nav.flashcards', to: '/flashcards', icon: Layers },
  { labelKey: 'nav.habits', to: '/habits', icon: Flame },
  { labelKey: 'nav.focus', to: '/focus', icon: Timer },
  { labelKey: 'nav.weeklyReview', to: '/weekly-review', icon: CalendarRange },
  { labelKey: 'nav.notifications', to: '/notifications', icon: Bell },
  { labelKey: 'nav.settings', to: '/settings', icon: Settings },
];

export function Sidebar({ isOpen, onClose }) {
  const { t } = useTranslation();
  const auth = useOptionalAuth();
  const isAdmin = auth?.user?.role === 'ADMIN';

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/20 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 h-dvh bg-white border-r border-slate-200/90 flex flex-col transition-transform duration-200 ease-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-xl bg-[#6366F1] text-white flex items-center justify-center shadow-xs">
              <CheckSquare className="h-4 w-4" />
            </div>
            <span className="text-base font-semibold tracking-tight text-[#0F172A]">
              {t('app.name')}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#0F172A] transition-colors cursor-pointer"
            aria-label={t('nav.closeMenu')}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map(({ labelKey, to, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-[#EEF2FF] text-[#4F46E5]'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-[#0F172A]'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="py-0.5">{t(labelKey)}</span>
            </NavLink>
          ))}

          {isAdmin && (
            <div className="pt-4 mt-4 border-t border-slate-100">
              <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {t('nav.adminSection')}
              </p>
              <div className="space-y-1">
                {ADMIN_NAV_ITEMS.map(({ labelKey, to, icon: Icon, end }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                        isActive
                          ? 'bg-[#EEF2FF] text-[#4F46E5]'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-[#0F172A]'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="py-0.5">{t(labelKey)}</span>
                  </NavLink>
                ))}
              </div>
            </div>
          )}
        </nav>

        <div className="p-4 border-t border-slate-100">
          <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/70 p-3">
            <p className="text-xs font-medium text-[#0F172A]">
              {t('app.workspace')}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 break-words">
              {t('app.timezone', { timezone: APP_TIMEZONE })}
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
