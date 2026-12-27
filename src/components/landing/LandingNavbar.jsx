import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Menu, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext.jsx';
import { LanguageSwitcher } from '../LanguageSwitcher.jsx';
import { LandingButtonLink } from './LandingButtonLink.jsx';

const NAV_LINKS = [
  { key: 'landing.nav.features', href: '#features' },
  { key: 'landing.nav.howItWorks', href: '#how-it-works' },
  { key: 'landing.nav.telegram', href: '#telegram' },
  { key: 'landing.nav.about', href: '#about' },
];

export function LandingNavbar() {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const headerRef = useRef(null);
  const menuButtonRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return undefined;

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        menuButtonRef.current?.focus();
      }
    }

    function handlePointerDown(event) {
      if (headerRef.current && !headerRef.current.contains(event.target)) {
        setMobileOpen(false);
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [mobileOpen]);

  const closeMobile = () => setMobileOpen(false);

  return (
    <header
      ref={headerRef}
      className={`sticky top-0 z-50 w-full transition-all duration-200 scroll-mt-20 ${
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
            <img
              src="/logo-icon.png"
              alt=""
              width={32}
              height={32}
              className="h-8 w-8 rounded-xl object-cover shadow-xs"
            />
            <span className="text-base font-semibold tracking-tight text-[#0F172A]">
              {t('app.name')}
            </span>
          </a>

          <nav
            className="hidden lg:flex items-center gap-1"
            aria-label={t('landing.nav.primaryNavigation')}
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

          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            <LanguageSwitcher variant="compact" />
            {isAuthenticated ? (
              <LandingButtonLink to="/dashboard" size="sm">
                {t('landing.nav.goToDashboard')}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </LandingButtonLink>
            ) : (
              <>
                <LandingButtonLink to="/login" variant="ghost" size="sm">
                  {t('landing.nav.login')}
                </LandingButtonLink>
                <LandingButtonLink to="/register" size="sm">
                  {t('landing.nav.getStarted')}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </LandingButtonLink>
              </>
            )}
          </div>

          <div className="flex lg:hidden items-center gap-2">
            <LanguageSwitcher variant="compact" />
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={
                mobileOpen ? t('landing.nav.closeMenu') : t('landing.nav.openMenu')
              }
              aria-expanded={mobileOpen}
              aria-controls="landing-mobile-menu"
              className="h-9 w-9 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>

      <div
        id="landing-mobile-menu"
        hidden={!mobileOpen}
        className="lg:hidden border-t border-slate-200 bg-white/95 backdrop-blur-md"
      >
        {mobileOpen && (
          <nav
            className="mx-auto max-w-6xl px-4 py-4 space-y-1"
            aria-label={t('landing.nav.mobileNavigation')}
          >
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
                <LandingButtonLink
                  to="/dashboard"
                  onClick={closeMobile}
                  className="w-full justify-center"
                >
                  {t('landing.nav.goToDashboard')}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </LandingButtonLink>
              ) : (
                <>
                  <LandingButtonLink
                    to="/login"
                    variant="secondary"
                    onClick={closeMobile}
                    className="w-full justify-center"
                  >
                    {t('landing.nav.login')}
                  </LandingButtonLink>
                  <LandingButtonLink
                    to="/register"
                    onClick={closeMobile}
                    className="w-full justify-center"
                  >
                    {t('landing.nav.getStarted')}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </LandingButtonLink>
                </>
              )}
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
