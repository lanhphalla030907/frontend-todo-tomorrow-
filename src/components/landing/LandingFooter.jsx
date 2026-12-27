import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext.jsx';
import { LanguageSwitcher } from '../LanguageSwitcher.jsx';

export function LandingFooter() {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();
  const year = new Date().getFullYear();

  return (
    <footer className="bg-white border-t border-slate-200/90">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-2 space-y-3">
            <a
              href="#home"
              className="inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#6366F1]/25 rounded-xl"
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
            <p className="text-sm text-[#64748B] max-w-sm leading-relaxed">
              {t('landing.footer.description')}
            </p>
            <div className="pt-1">
              <LanguageSwitcher />
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
              {t('landing.footer.productHeading')}
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a
                  href="#features"
                  className="text-slate-600 hover:text-[#0F172A] transition-colors"
                >
                  {t('landing.footer.features')}
                </a>
              </li>
              <li>
                <a
                  href="#how-it-works"
                  className="text-slate-600 hover:text-[#0F172A] transition-colors"
                >
                  {t('landing.footer.howItWorks')}
                </a>
              </li>
              <li>
                <a
                  href="#telegram"
                  className="text-slate-600 hover:text-[#0F172A] transition-colors"
                >
                  {t('landing.footer.telegram')}
                </a>
              </li>
              <li>
                <a
                  href="#about"
                  className="text-slate-600 hover:text-[#0F172A] transition-colors"
                >
                  {t('landing.footer.preview')}
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
              {t('landing.footer.accountHeading')}
            </h3>
            <ul className="space-y-2.5 text-sm">
              {isAuthenticated ? (
                <li>
                  <Link
                    to="/dashboard"
                    className="text-slate-600 hover:text-[#0F172A] transition-colors"
                  >
                    {t('landing.nav.goToDashboard')}
                  </Link>
                </li>
              ) : (
                <>
                  <li>
                    <Link
                      to="/login"
                      className="text-slate-600 hover:text-[#0F172A] transition-colors"
                    >
                      {t('landing.footer.login')}
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/register"
                      className="text-slate-600 hover:text-[#0F172A] transition-colors"
                    >
                      {t('landing.footer.register')}
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 text-center sm:text-left">
          <p>{t('landing.footer.copyright', { year })}</p>
          <p>{t('landing.hero.tagline')}</p>
        </div>
      </div>
    </footer>
  );
}
