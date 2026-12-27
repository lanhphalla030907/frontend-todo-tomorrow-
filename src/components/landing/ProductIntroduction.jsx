import { BookOpen, Repeat, Target } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LandingSectionHeading } from './LandingSectionHeading.jsx';
import { RevealSection } from './RevealSection.jsx';

const PILLARS = [
  { key: 'plan', icon: Target, tone: 'text-[#6366F1] bg-[#EEF2FF]' },
  { key: 'build', icon: Repeat, tone: 'text-emerald-600 bg-emerald-50' },
  { key: 'reflect', icon: BookOpen, tone: 'text-amber-600 bg-amber-50' },
];

export function ProductIntroduction() {
  const { t } = useTranslation();

  return (
    <section id="introduction" className="scroll-mt-20 py-20 sm:py-24 bg-white border-y border-slate-200/80">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <LandingSectionHeading
          eyebrowKey="landing.introduction.eyebrow"
          titleKey="landing.introduction.title"
          descriptionKey="landing.introduction.description"
        />

        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
          {PILLARS.map(({ key, icon: Icon, tone }, index) => (
            <RevealSection key={key} delay={index * 60}>
              <div className="h-full rounded-2xl border border-slate-200/90 bg-[#F8FAFC]/60 p-6">
                <div
                  className={`h-11 w-11 rounded-xl flex items-center justify-center mb-4 ${tone}`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="text-base font-semibold text-[#0F172A]">
                  {t(`landing.introduction.pillars.${key}.title`)}
                </h3>
                <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
                  {t(`landing.introduction.pillars.${key}.description`)}
                </p>
              </div>
            </RevealSection>
          ))}
        </div>
      </div>
    </section>
  );
}
