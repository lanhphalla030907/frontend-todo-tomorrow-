import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext.jsx';
import { LandingButtonLink } from './LandingButtonLink.jsx';

export function AuthAwareCta({
  guestKey,
  dashboardKey,
  secondaryHref,
  secondaryKey,
  className = '',
}) {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();

  if (isAuthenticated) {
    return (
      <LandingButtonLink
        to="/dashboard"
        size="lg"
        className={`w-full sm:w-auto px-6 ${className}`}
      >
        {t(dashboardKey)}
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </LandingButtonLink>
    );
  }

  return (
    <>
      <LandingButtonLink
        to="/register"
        size="lg"
        className={`w-full sm:w-auto px-6 ${className}`}
      >
        {t(guestKey)}
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </LandingButtonLink>
      {secondaryHref && secondaryKey && (
        <LandingButtonLink
          href={secondaryHref}
          variant="secondary"
          size="lg"
          className="w-full sm:w-auto px-6"
        >
          {t(secondaryKey)}
        </LandingButtonLink>
      )}
    </>
  );
}

export function AuthFooterPrompt() {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();

  if (isAuthenticated) return null;

  return (
    <p className="text-sm text-slate-300">
      {t('landing.cta.secondaryPrompt')}{' '}
      <Link
        to="/login"
        className="font-medium text-indigo-300 hover:text-white underline underline-offset-4 transition-colors"
      >
        {t('landing.cta.secondaryLink')}
      </Link>
    </p>
  );
}
