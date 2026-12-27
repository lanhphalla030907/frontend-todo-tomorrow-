import { BarChart3, BookOpen, ListTodo, Sparkles, Timer } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LandingSectionHeading } from './LandingSectionHeading.jsx';
import { RevealSection } from './RevealSection.jsx';

const STEPS = [
  { key: 'plan', icon: ListTodo },
  { key: 'execute', icon: Timer },
  { key: 'learn', icon: BookOpen },
  { key: 'review', icon: BarChart3 },
  { key: 'improve', icon: Sparkles },
];

export function WorkflowSection() {
  const { t } = useTranslation();

  return (
    <section id="how-it-works" className="scroll-mt-20 py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <LandingSectionHeading
          eyebrowKey="landing.howItWorks.eyebrow"
          titleKey="landing.howItWorks.title"
          descriptionKey="landing.howItWorks.description"
        />

        <div className="relative mt-14">
          <div
            className="hidden lg:block absolute top-7 left-[10%] right-[10%] h-px bg-gradient-to-r from-transparent via-[#C7D2FE] to-transparent pointer-events-none"
            aria-hidden="true"
          />
          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-5">
            {STEPS.map(({ key, icon: Icon }, index) => (
              <li key={key} className="relative">
                <RevealSection delay={index * 70} className="h-full">
                  <div className="h-full rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
                    <div className="relative inline-flex h-14 w-14 rounded-2xl bg-[#EEF2FF] text-[#4F46E5] border border-[#C7D2FE]/70 items-center justify-center mb-4">
                      <Icon className="h-6 w-6" aria-hidden="true" />
                      <span className="absolute -top-2 -right-2 h-6 min-w-6 px-1.5 rounded-full bg-[#6366F1] text-white text-[11px] font-semibold flex items-center justify-center shadow-xs">
                        {t(`landing.workflow.steps.${key}.number`)}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-[#0F172A]">
                      {t(`landing.workflow.steps.${key}.title`)}
                    </h3>
                    <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
                      {t(`landing.workflow.steps.${key}.description`)}
                    </p>
                  </div>
                </RevealSection>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
