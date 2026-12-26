import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckSquare, Menu, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext.jsx';
import { LanguageSwitcher } from '../LanguageSwitcher.jsx';
import { Button } from '../ui/index.js';

const NAV_LINKS = [
  { key: 'landing.nav.home', href: '#home' },
  { key: 'landing.nav.features', href: '#features' },
  { key: 'landing.nav.howItWorks', href: '#how-it-works' },
  { key: 'landing.nav.about', href: '#about' },
];

export function LandingNavbar() {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const closeMobile = () => setMobileOpen(false);

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-all duration-200 ${
        scrolled
          ? 'bg-white/90 backdrop-blur-md border-b border-slate-200/80 shadow-xs'
          : 'bg-[#F8FAFC]/80 backdrop-blur-sm border-b border-transparent'
      }`}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          <a
            href="#home"
            className="flex items-center gap-2.5 shrink-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#6366F1]/25 rounded-xl"
          >
            <div className="h-8 w-8 rounded-xl bg-[#6366F1] text-white flex items-center justify-center shadow-xs">
              <CheckSquare className="h-4 w-4" />
            </div>
            <span className="text-base font-semibold tracking-tight text-[#0F172A]">
              {t('app.name')}
            </span>
          </a>

          <nav
            className="hidden md:flex items-center gap-1"
            aria-label="Primary navigation"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="px-3.5 py-2 text-sm font-medium text-slate-600 hover:text-[#0F172A] hover:bg-slate-100/80 rounded-xl transition-colors whitespace-nowrap"
              >
                {t(link.key)}
              </a>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            <LanguageSwitcher variant="compact" />
            {isAuthenticated ? (
              <Link to="/dashboard">
                <Button size="sm">
                  {t('landing.nav.goToDashboard')}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    {t('landing.nav.login')}
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">
                    {t('landing.nav.getStarted')}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </>
            )}
          </div>

          <div className="flex md:hidden items-center gap-2">
            <LanguageSwitcher variant="compact" />
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={
                mobileOpen ? t('landing.nav.closeMenu') : t('landing.nav.openMenu')
              }
              aria-expanded={mobileOpen}
              className="h-9 w-9 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white/95 backdrop-blur-md">
          <div className="mx-auto max-w-6xl px-4 py-4 space-y-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={closeMobile}
                className="block px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0F172A] transition-colors"
              >
                {t(link.key)}
              </a>
            ))}
            <div className="pt-3 mt-2 border-t border-slate-100 flex flex-col gap-2">
              {isAuthenticated ? (
                <Link to="/dashboard" onClick={closeMobile}>
                  <Button className="w-full justify-center">
                    {t('landing.nav.goToDashboard')}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to="/login" onClick={closeMobile}>
                    <Button variant="secondary" className="w-full justify-center">
                      {t('landing.nav.login')}
                    </Button>
                  </Link>
                  <Link to="/register" onClick={closeMobile}>
                    <Button className="w-full justify-center">
                      {t('landing.nav.getStarted')}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
