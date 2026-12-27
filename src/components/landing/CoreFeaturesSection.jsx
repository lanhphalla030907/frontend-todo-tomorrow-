import {
  BarChart3,
  CalendarDays,
  CheckSquare,
  Flame,
  LayoutDashboard,
  Layers,
  NotebookPen,
  PenLine,
  Send,
  Timer,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LandingSectionHeading } from './LandingSectionHeading.jsx';
import { RevealSection } from './RevealSection.jsx';

const GROUPS = [
  {
    key: 'plan',
    accent: 'text-[#6366F1] bg-[#EEF2FF] border-[#C7D2FE]/70',
    grid: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
    items: [
      { key: 'tasks', icon: CheckSquare },
      { key: 'calendar', icon: CalendarDays },
      { key: 'notes', icon: NotebookPen },
    ],
  },
  {
    key: 'build',
    accent: 'text-emerald-600 bg-emerald-50 border-emerald-200/70',
    grid: 'grid-cols-1 md:grid-cols-2',
    items: [
      { key: 'habits', icon: Flame },
      { key: 'focus', icon: Timer },
    ],
  },
  {
    key: 'learnReflect',
    accent: 'text-amber-600 bg-amber-50 border-amber-200/70',
    grid: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
    items: [
      { key: 'flashcards', icon: Layers },
      { key: 'weeklyReview', icon: BarChart3 },
      { key: 'weeklyReflection', icon: PenLine },
    ],
  },
  {
    key: 'stayOnTrack',
    accent: 'text-sky-600 bg-sky-50 border-sky-200/70',
    grid: 'grid-cols-1 md:grid-cols-2',
    items: [
      { key: 'telegram', icon: Send },
      { key: 'dashboard', icon: LayoutDashboard },
    ],
  },
];

export function CoreFeaturesSection() {
  const { t } = useTranslation();

  return (
    <section id="features" className="scroll-mt-20 py-20 sm:py-24 bg-white border-y border-slate-200/80">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <LandingSectionHeading
          eyebrowKey="landing.features.eyebrow"
          titleKey="landing.features.title"
          descriptionKey="landing.features.description"
        />

        <div className="mt-14 space-y-12">
          {GROUPS.map((group, groupIndex) => (
            <RevealSection key={group.key} delay={groupIndex * 60}>
              <div>
                <div className="flex flex-wrap items-baseline gap-3 mb-5">
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-lg border text-[11px] font-semibold tracking-wider uppercase ${group.accent}`}
                  >
                    {t(`landing.features.groups.${group.key}.label`)}
                  </span>
                  <h3 className="text-sm font-medium text-slate-500">
                    {t(`landing.features.groups.${group.key}.title`)}
                  </h3>
                </div>

                <div className={`grid ${group.grid} gap-4 sm:gap-5`}>
                  {group.items.map(({ key, icon: Icon }) => (
                    <div
                      key={key}
                      className="h-full rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C7D2FE] hover:shadow-md hover:shadow-slate-900/5"
                    >
                      <div
                        className={`h-10 w-10 rounded-xl flex items-center justify-center mb-4 border ${group.accent}`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <h4 className="text-base font-semibold text-[#0F172A]">
                        {t(`landing.features.groups.${group.key}.items.${key}.title`)}
                      </h4>
                      <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
                        {t(`landing.features.groups.${group.key}.items.${key}.description`)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </RevealSection>
          ))}
        </div>
      </div>
    </section>
  );
}
