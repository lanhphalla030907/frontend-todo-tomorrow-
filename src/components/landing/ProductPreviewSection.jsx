import { useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  Calendar,
  Flame,
  Layers,
  LayoutDashboard,
  ListTodo,
  NotebookPen,
  PenLine,
  Timer,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LandingSectionHeading } from './LandingSectionHeading.jsx';
import { PreviewPanel } from './PreviewPanels.jsx';
import { RevealSection } from './RevealSection.jsx';

const TABS = [
  { id: 'dashboard', icon: LayoutDashboard, labelKey: 'landing.showcase.tabs.dashboard' },
  { id: 'tasks', icon: ListTodo, labelKey: 'landing.showcase.tabs.tasks' },
  { id: 'calendar', icon: Calendar, labelKey: 'landing.showcase.tabs.calendar' },
  { id: 'notes', icon: NotebookPen, labelKey: 'landing.showcase.tabs.notes' },
  { id: 'habits', icon: Flame, labelKey: 'landing.showcase.tabs.habits' },
  { id: 'focus', icon: Timer, labelKey: 'landing.showcase.tabs.focus' },
  { id: 'flashcards', icon: Layers, labelKey: 'landing.showcase.tabs.flashcards' },
  { id: 'weeklyReview', icon: BarChart3, labelKey: 'landing.showcase.tabs.weeklyReview' },
  { id: 'weeklyReflection', icon: PenLine, labelKey: 'landing.showcase.tabs.weeklyReflection' },
  { id: 'notifications', icon: Bell, labelKey: 'landing.showcase.tabs.notifications' },
];

export function ProductPreviewSection() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState('dashboard');
  const tabRefs = useRef([]);

  function handleTabKeyDown(event, index) {
    let nextIndex;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TABS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = TABS.length - 1;
    else return;

    event.preventDefault();
    setActiveTab(TABS[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <section id="about" className="scroll-mt-20 py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <LandingSectionHeading
          eyebrowKey="landing.showcase.eyebrow"
          titleKey="landing.showcase.title"
          descriptionKey="landing.showcase.description"
        />

        <RevealSection delay={100} className="mt-10">
          <div
            className="flex flex-wrap justify-center gap-2 mb-6"
            role="tablist"
            aria-label={t('landing.showcase.title')}
          >
            {TABS.map(({ id, icon: Icon, labelKey }, index) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  ref={(node) => {
                    tabRefs.current[index] = node;
                  }}
                  type="button"
                  role="tab"
                  id={`preview-tab-${id}`}
                  aria-selected={isActive}
                  aria-controls="preview-panel"
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => setActiveTab(id)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium border transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#6366F1]/25 ${
                    isActive
                      ? 'bg-[#6366F1] text-white border-[#6366F1] shadow-xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-[#0F172A]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t(labelKey)}</span>
                </button>
              );
            })}
          </div>

          <div
            id="preview-panel"
            role="tabpanel"
            aria-labelledby={`preview-tab-${activeTab}`}
            className="max-w-4xl mx-auto"
          >
            <PreviewPanel id={activeTab} />
          </div>

          <p className="mt-4 text-center text-xs text-slate-500">
            {t('landing.showcase.demoDisclaimer')}
          </p>
        </RevealSection>
      </div>
    </section>
  );
}
