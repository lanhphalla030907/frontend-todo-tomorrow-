import { Link, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Menu, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext.jsx';
import { Button } from '../components/ui/Button.jsx';
import { LanguageSwitcher } from '../components/LanguageSwitcher.jsx';

export function Header({ onMenuClick }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((part) => part[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'TM';

  return (
    <header className="h-16 bg-white/90 backdrop-blur-xs border-b border-slate-200/90 sticky top-0 z-20 px-4 sm:px-6 flex items-center justify-between gap-3 sm:gap-4">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <button
          type="button"
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-[#0F172A] transition-colors cursor-pointer"
          aria-label={t('nav.openMenu')}
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="hidden sm:flex items-center gap-2 h-9 px-3 rounded-xl bg-[#F8FAFC] border border-slate-200/80 text-slate-400 text-sm w-full max-w-xs">
          <Search className="h-4 w-4 shrink-0" />
          <span className="truncate">{t('header.searchPlaceholder')}</span>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <LanguageSwitcher variant="compact" />

        <Link
          to="/notifications"
          className="h-9 w-9 rounded-xl border border-slate-200/80 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-50 hover:text-[#0F172A] transition-colors shrink-0"
          aria-label={t('header.notificationsAriaLabel')}
        >
          <Bell className="h-4 w-4" />
        </Link>

        <Link
          to="/settings"
          className="flex items-center gap-2.5 pl-1 pr-2.5 py-1 rounded-xl hover:bg-slate-50 transition-colors shrink-0"
        >
          <div className="h-8 w-8 rounded-full bg-[#EEF2FF] text-[#4F46E5] border border-[#C7D2FE]/60 flex items-center justify-center text-xs font-semibold shrink-0">
            {initials}
          </div>
          <div className="hidden md:block text-left leading-tight">
            <p className="text-sm font-medium text-[#0F172A]">
              {user?.name || t('common.guest')}
            </p>
            <p className="text-xs text-slate-500">
              {user?.email || t('common.notSignedIn')}
            </p>
          </div>
        </Link>

        {user && (
          <Button
            variant="ghost"
            size="icon"
            onClick={handleLogout}
            aria-label={t('header.signOut')}
            title={t('header.signOut')}
          >
            <LogOut className="h-4 w-4" />
          </Button>
        )}
      </div>
    </header>
  );
}
