import { Badge } from '../components/ui/index.js';
import { AuthAwareCta, AuthFooterPrompt } from '../components/landing/AuthAwareCta.jsx';
import { CoreFeaturesSection } from '../components/landing/CoreFeaturesSection.jsx';
import { HeroPreview } from '../components/landing/HeroPreview.jsx';
import { LandingFooter } from '../components/landing/LandingFooter.jsx';
import { LandingNavbar } from '../components/landing/LandingNavbar.jsx';
import { ProductIntroduction } from '../components/landing/ProductIntroduction.jsx';
import { ProductPreviewSection } from '../components/landing/ProductPreviewSection.jsx';
import { RevealSection } from '../components/landing/RevealSection.jsx';
import { TelegramSection } from '../components/landing/TelegramSection.jsx';
import { WorkflowSection } from '../components/landing/WorkflowSection.jsx';
import { useTranslation } from 'react-i18next';

export function LandingPage() {
  const { t } = useTranslation();

  return (
    <div className="landing-page min-h-screen bg-[#F8FAFC] text-[#0F172A] overflow-x-clip">
      {/* 1. Navbar */}
      <LandingNavbar />

      <main>
        {/* 2. Hero */}
        <section id="home" className="scroll-mt-20 relative pt-14 pb-20 sm:pt-20 sm:pb-28">
          <div
            className="absolute inset-x-0 top-0 -z-10 h-[520px] bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.12),_transparent_65%)] pointer-events-none"
            aria-hidden="true"
          />

          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
              <div className="lg:col-span-6 animate-fade-up">
                <Badge tone="indigo" className="mb-5">
                  {t('landing.hero.badge')}
                </Badge>

                <h1
                  aria-label={t('landing.hero.tagline')}
                  className="text-3xl sm:text-4xl lg:text-[2.9rem] font-bold tracking-tight text-[#0F172A] leading-[1.16]"
                >
                  <span className="block">{t('landing.hero.headlineLine1')}</span>{' '}
                  <span className="block bg-gradient-to-r from-[#6366F1] to-[#4F46E5] bg-clip-text text-transparent">
                    {t('landing.hero.headlineLine2')}
                  </span>
                </h1>

                <p className="mt-5 text-sm sm:text-base lg:text-[1.0625rem] text-[#64748B] max-w-xl leading-relaxed">
                  {t('landing.hero.description')}
                </p>

                <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <AuthAwareCta
                    guestKey="landing.hero.primaryCta"
                    dashboardKey="landing.hero.dashboardCta"
                    secondaryHref="#features"
                    secondaryKey="landing.hero.secondaryCta"
                  />
                </div>

                <p className="mt-5 text-xs text-slate-500 leading-relaxed">
                  {t('landing.hero.trustNote')}
                </p>
              </div>

              <div className="lg:col-span-6 animate-fade-up" style={{ animationDelay: '120ms' }}>
                <HeroPreview />
              </div>
            </div>
          </div>
        </section>

        {/* 3. Product Introduction */}
        <ProductIntroduction />

        {/* 4. Grouped Core Features */}
        <CoreFeaturesSection />

        {/* 5. Productivity Workflow */}
        <WorkflowSection />

        {/* 6. Telegram Integration */}
        <TelegramSection />

        {/* 7. Product Preview */}
        <ProductPreviewSection />

        {/* 8. Final CTA */}
        <section className="py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <RevealSection>
              <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#312E81] px-6 py-14 sm:px-12 sm:py-16 text-center shadow-[0_24px_60px_-20px_rgba(15,23,42,0.35)]">
                <div
                  className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#6366F1]/25 blur-3xl pointer-events-none"
                  aria-hidden="true"
                />
                <div
                  className="absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-indigo-400/20 blur-3xl pointer-events-none"
                  aria-hidden="true"
                />

                <div className="relative mx-auto max-w-2xl">
                  <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight text-white">
                    {t('landing.cta.title')}
                  </h2>
                  <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed">
                    {t('landing.cta.description')}
                  </p>

                  <div className="mt-8 flex flex-col items-center gap-4">
                    <AuthAwareCta
                      guestKey="landing.cta.primaryButton"
                      dashboardKey="landing.cta.dashboardButton"
                      className="px-7"
                    />
                    <AuthFooterPrompt />
                  </div>
                </div>
              </div>
            </RevealSection>
          </div>
        </section>
      </main>

      {/* 9. Footer */}
      <LandingFooter />
    </div>
  );
}
