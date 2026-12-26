import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Bell,
  Calendar,
  CheckSquare,
  ListTodo,
  NotebookPen,
  Send,
  Settings,
  UserPlus,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext.jsx';
import { Badge, Button } from '../components/ui/index.js';
import { LandingNavbar } from '../components/landing/LandingNavbar.jsx';
import { HeroPreview } from '../components/landing/HeroPreview.jsx';
import { TelegramSection } from '../components/landing/TelegramSection.jsx';
import { ProductPreviewSection } from '../components/landing/ProductPreviewSection.jsx';
import { LandingFooter } from '../components/landing/LandingFooter.jsx';
import { RevealSection } from '../components/landing/RevealSection.jsx';

const FEATURES = [
  { key: 'tasks', icon: CheckSquare, tone: 'text-[#6366F1] bg-[#EEF2FF]' },
  { key: 'notes', icon: NotebookPen, tone: 'text-sky-600 bg-sky-50' },
  { key: 'telegram', icon: Send, tone: 'text-indigo-600 bg-indigo-50' },
  { key: 'calendar', icon: Calendar, tone: 'text-emerald-600 bg-emerald-50' },
  { key: 'analytics', icon: BarChart3, tone: 'text-amber-600 bg-amber-50' },
  { key: 'settings', icon: Settings, tone: 'text-slate-700 bg-slate-100' },
];

const STEPS = [
  { key: 'step1', icon: UserPlus },
  { key: 'step2', icon: ListTodo },
  { key: 'step3', icon: Bell },
];

export function LandingPage() {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] overflow-x-clip">
      <LandingNavbar />

      <main>
        {/* Hero Section */}
        <section id="home" className="relative pt-14 pb-20 sm:pt-20 sm:pb-28">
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

                <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-[#0F172A] leading-[1.12]">
                  <span className="block">{t('landing.hero.headlineLine1')}</span>
                  <span className="block bg-gradient-to-r from-[#6366F1] to-[#4F46E5] bg-clip-text text-transparent">
                    {t('landing.hero.headlineLine2')}
                  </span>
                </h1>

                <p className="mt-5 text-base sm:text-lg text-[#64748B] max-w-xl leading-relaxed">
                  {t('landing.hero.description')}
                </p>

                <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  {isAuthenticated ? (
                    <Link to="/dashboard">
                      <Button size="lg" className="w-full sm:w-auto px-6">
                        {t('landing.hero.dashboardCta')}
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  ) : (
                    <Link to="/register">
                      <Button size="lg" className="w-full sm:w-auto px-6">
                        {t('landing.hero.primaryCta')}
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  )}

                  <a href="#features">
                    <Button
                      variant="secondary"
                      size="lg"
                      className="w-full sm:w-auto px-6"
                    >
                      {t('landing.hero.secondaryCta')}
                    </Button>
                  </a>
                </div>

                <p className="mt-5 text-xs text-slate-500">
                  {t('landing.hero.trustNote')}
                </p>
              </div>

              <div className="lg:col-span-6 animate-fade-up" style={{ animationDelay: '120ms' }}>
                <HeroPreview />
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="py-20 sm:py-24 bg-white border-y border-slate-200/80">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <RevealSection className="text-center max-w-2xl mx-auto">
              <Badge tone="indigo" className="mb-4">
                {t('landing.features.eyebrow')}
              </Badge>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A]">
                {t('landing.features.title')}
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#64748B]">
                {t('landing.features.description')}
              </p>
            </RevealSection>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
              {FEATURES.map(({ key, icon: Icon, tone }, index) => (
                <RevealSection key={key} delay={index * 60}>
                  <div className="h-full rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C7D2FE] hover:shadow-md hover:shadow-slate-900/5">
                    <div
                      className={`h-11 w-11 rounded-xl flex items-center justify-center mb-4 ${tone}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-semibold text-[#0F172A]">
                      {t(`landing.features.items.${key}.title`)}
                    </h3>
                    <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
                      {t(`landing.features.items.${key}.description`)}
                    </p>
                  </div>
                </RevealSection>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section id="how-it-works" className="py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <RevealSection className="text-center max-w-2xl mx-auto">
              <Badge tone="indigo" className="mb-4">
                {t('landing.howItWorks.eyebrow')}
              </Badge>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A]">
                {t('landing.howItWorks.title')}
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#64748B]">
                {t('landing.howItWorks.description')}
              </p>
            </RevealSection>

            <div className="relative mt-14 grid grid-cols-1 md:grid-cols-3 gap-8">
              <div
                className="hidden md:block absolute top-11 left-[16%] right-[16%] h-px bg-gradient-to-r from-transparent via-[#C7D2FE] to-transparent pointer-events-none"
                aria-hidden="true"
              />

              {STEPS.map(({ key, icon: Icon }, index) => (
                <RevealSection key={key} delay={index * 100} className="relative">
                  <div className="h-full rounded-2xl border border-slate-200/90 bg-white p-6 text-center shadow-xs">
                    <div className="relative mx-auto h-14 w-14 rounded-2xl bg-[#EEF2FF] text-[#4F46E5] border border-[#C7D2FE]/70 flex items-center justify-center mb-5">
                      <Icon className="h-6 w-6" />
                      <span className="absolute -top-2 -right-2 h-6 min-w-6 px-1.5 rounded-full bg-[#6366F1] text-white text-[11px] font-semibold flex items-center justify-center shadow-xs">
                        {t(`landing.howItWorks.steps.${key}.number`)}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-[#0F172A]">
                      {t(`landing.howItWorks.steps.${key}.title`)}
                    </h3>
                    <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
                      {t(`landing.howItWorks.steps.${key}.description`)}
                    </p>
                  </div>
                </RevealSection>
              ))}
            </div>
          </div>
        </section>

        {/* Telegram Integration Section */}
        <TelegramSection />

        {/* Product Preview Section */}
        <ProductPreviewSection />

        {/* Final CTA Section */}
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
                    {isAuthenticated ? (
                      <Link to="/dashboard">
                        <Button
                          size="lg"
                          className="px-7 bg-[#6366F1] hover:bg-[#4F46E5] text-white"
                        >
                          {t('landing.cta.dashboardButton')}
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                      </Link>
                    ) : (
                      <>
                        <Link to="/register">
                          <Button
                            size="lg"
                            className="px-7 bg-[#6366F1] hover:bg-[#4F46E5] text-white"
                          >
                            {t('landing.cta.primaryButton')}
                            <ArrowRight className="h-4 w-4" />
                          </Button>
                        </Link>
                        <p className="text-sm text-slate-300">
                          {t('landing.cta.secondaryPrompt')}{' '}
                          <Link
                            to="/login"
                            className="font-medium text-indigo-300 hover:text-white underline underline-offset-4 transition-colors"
                          >
                            {t('landing.cta.secondaryLink')}
                          </Link>
                        </p>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </RevealSection>
          </div>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}
