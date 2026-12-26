import { useState } from 'react';
import {
  Bell,
  Calendar,
  CheckCircle2,
  Circle,
  LayoutDashboard,
  ListTodo,
  NotebookPen,
  Pin,
  Send,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge } from '../ui/index.js';
import { HeroPreview } from './HeroPreview.jsx';
import { RevealSection } from './RevealSection.jsx';

const TABS = [
  { id: 'dashboard', icon: LayoutDashboard, labelKey: 'landing.showcase.tabs.dashboard' },
  { id: 'tasks', icon: ListTodo, labelKey: 'landing.showcase.tabs.tasks' },
  { id: 'calendar', icon: Calendar, labelKey: 'landing.showcase.tabs.calendar' },
  { id: 'notes', icon: NotebookPen, labelKey: 'landing.showcase.tabs.notes' },
  { id: 'notifications', icon: Bell, labelKey: 'landing.showcase.tabs.notifications' },
];

const CALENDAR_DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
const EVENT_DAYS = new Set([9, 14, 19, 25, 28]);

function TasksPreview() {
  const { t } = useTranslation();
  const items = [
    {
      title: t('landing.showcase.tasks.item1'),
      time: t('landing.showcase.tasks.item1Time'),
      done: false,
    },
    {
      title: t('landing.showcase.tasks.item2'),
      time: t('landing.showcase.tasks.item2Time'),
      done: false,
    },
    {
      title: t('landing.showcase.tasks.item3'),
      time: t('landing.showcase.tasks.item3Time'),
      done: true,
    },
    {
      title: t('landing.showcase.tasks.item4'),
      time: t('landing.showcase.tasks.item4Time'),
      done: false,
    },
  ];

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white shadow-[0_16px_40px_-15px_rgba(15,23,42,0.1)] p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <span className="px-3 py-1 rounded-lg bg-[#EEF2FF] text-[#4F46E5] text-xs font-medium">
            {t('landing.showcase.tasks.filterAll')}
          </span>
          <span className="px-3 py-1 rounded-lg text-slate-600 bg-slate-100/80 text-xs font-medium">
            {t('landing.showcase.tasks.filterPending')}
          </span>
          <span className="px-3 py-1 rounded-lg text-slate-600 bg-slate-100/80 text-xs font-medium">
            {t('landing.showcase.tasks.filterCompleted')}
          </span>
        </div>
        <Badge tone="indigo">{t('landing.preview.demoBadge')}</Badge>
      </div>

      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 overflow-hidden">
        {items.map((item) => (
          <li
            key={item.title}
            className="px-4 py-3.5 flex items-center justify-between gap-3 bg-white hover:bg-slate-50/70 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              {item.done ? (
                <CheckCircle2 className="h-4.5 w-4.5 text-emerald-500 shrink-0" />
              ) : (
                <Circle className="h-4.5 w-4.5 text-slate-300 shrink-0" />
              )}
              <div className="min-w-0">
                <p
                  className={`text-sm font-medium truncate ${
                    item.done ? 'line-through text-slate-400' : 'text-[#0F172A]'
                  }`}
                >
                  {item.title}
                </p>
                <p className="text-xs text-slate-500 truncate">{item.time}</p>
              </div>
            </div>
            <Badge tone={item.done ? 'success' : 'neutral'} className="shrink-0">
              {item.done ? t('common.done') : t('common.pending')}
            </Badge>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CalendarPreview() {
  const { t } = useTranslation();
  const weekdays = t('calendar.weekdays', { returnObjects: true });

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white shadow-[0_16px_40px_-15px_rgba(15,23,42,0.1)] p-5 sm:p-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-semibold text-[#0F172A]">
              {t('landing.showcase.calendar.monthTitle')}
            </p>
            <Badge tone="indigo">{t('landing.preview.demoBadge')}</Badge>
          </div>
          <div className="grid grid-cols-7 gap-1 mb-2">
            {(Array.isArray(weekdays) ? weekdays : ['S', 'M', 'T', 'W', 'T', 'F', 'S']).map(
              (day, i) => (
                <span
                  key={`${day}-${i}`}
                  className="text-center text-[11px] font-medium text-slate-400 py-1 truncate"
                >
                  {String(day).slice(0, 3)}
                </span>
              ),
            )}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            <span className="h-9" />
            <span className="h-9" />
            {CALENDAR_DAYS.map((day) => {
              const isSelected = day === 25;
              const hasEvent = EVENT_DAYS.has(day);
              return (
                <div
                  key={day}
                  className={`h-9 rounded-lg flex flex-col items-center justify-center text-xs font-medium ${
                    isSelected
                      ? 'bg-[#6366F1] text-white shadow-xs'
                      : 'text-slate-700 hover:bg-slate-50 border border-transparent hover:border-slate-200/70'
                  }`}
                >
                  <span>{day}</span>
                  {hasEvent && (
                    <span
                      className={`h-1 w-1 rounded-full mt-0.5 ${
                        isSelected ? 'bg-white' : 'bg-[#6366F1]'
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#0F172A]">
              {t('landing.showcase.calendar.selectedDate')}
            </p>
            <Badge tone="indigo">{t('landing.showcase.calendar.scheduledLabel')}</Badge>
          </div>
          <div className="space-y-2.5">
            <div className="rounded-xl bg-white border border-slate-200/80 p-3">
              <p className="text-sm font-medium text-[#0F172A]">
                {t('landing.showcase.calendar.event1')}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('landing.showcase.calendar.event1Time')}
              </p>
            </div>
            <div className="rounded-xl bg-white border border-slate-200/80 p-3">
              <p className="text-sm font-medium text-[#0F172A]">
                {t('landing.showcase.calendar.event2')}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('landing.showcase.calendar.event2Time')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function NotesPreview() {
  const { t } = useTranslation();
  const notes = [
    {
      title: t('landing.showcase.notes.note1Title'),
      body: t('landing.showcase.notes.note1Body'),
      pinned: true,
    },
    {
      title: t('landing.showcase.notes.note2Title'),
      body: t('landing.showcase.notes.note2Body'),
      pinned: true,
    },
    {
      title: t('landing.showcase.notes.note3Title'),
      body: t('landing.showcase.notes.note3Body'),
      pinned: false,
    },
  ];

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white shadow-[0_16px_40px_-15px_rgba(15,23,42,0.1)] p-5 sm:p-6">
      <div className="flex items-center justify-end mb-4">
        <Badge tone="indigo">{t('landing.preview.demoBadge')}</Badge>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {notes.map((note) => (
          <div
            key={note.title}
            className="rounded-xl border border-slate-200/80 bg-[#F8FAFC]/60 p-4 space-y-2 hover:border-slate-300 transition-colors"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-semibold text-[#0F172A]">{note.title}</p>
              {note.pinned && (
                <Pin className="h-3.5 w-3.5 text-[#6366F1] shrink-0 mt-0.5" />
              )}
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">{note.body}</p>
            {note.pinned && (
              <div className="pt-1">
                <Badge tone="indigo">{t('landing.showcase.notes.pinned')}</Badge>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function NotificationsPreview() {
  const { t } = useTranslation();

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white shadow-[0_16px_40px_-15px_rgba(15,23,42,0.1)] p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-[#0F172A]">
          {t('landing.showcase.notifications.prefTitle')}
        </p>
        <Badge tone="indigo">{t('landing.preview.demoBadge')}</Badge>
      </div>

      <div className="space-y-3">
        <div className="rounded-xl border border-slate-200/80 p-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[#0F172A]">
              {t('landing.showcase.notifications.telegramLabel')}
            </p>
            <p className="text-xs text-slate-500">
              {t('landing.showcase.notifications.telegramDesc')}
            </p>
          </div>
          <span
            className="h-6 w-11 rounded-full bg-[#6366F1] p-0.5 flex items-center justify-end shrink-0"
            aria-hidden="true"
          >
            <span className="h-5 w-5 rounded-full bg-white shadow-xs" />
          </span>
        </div>

        <div className="rounded-xl border border-slate-200/80 p-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[#0F172A]">
              {t('landing.showcase.notifications.pushLabel')}
            </p>
            <p className="text-xs text-slate-500">
              {t('landing.showcase.notifications.pushDesc')}
            </p>
          </div>
          <span
            className="h-6 w-11 rounded-full bg-slate-200 p-0.5 flex items-center justify-start shrink-0"
            aria-hidden="true"
          >
            <span className="h-5 w-5 rounded-full bg-white shadow-xs" />
          </span>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <Send className="h-4 w-4 text-[#6366F1] mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-medium text-[#0F172A]">
                {t('landing.showcase.notifications.connTitle')}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('landing.showcase.notifications.connDesc')}
              </p>
            </div>
          </div>
          <Badge tone="neutral" className="shrink-0 self-start sm:self-center">
            {t('landing.showcase.notifications.connStatus')}
          </Badge>
        </div>
      </div>
    </div>
  );
}

export function ProductPreviewSection() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState('dashboard');

  return (
    <section id="about" className="py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <RevealSection className="text-center max-w-2xl mx-auto">
          <Badge tone="indigo" className="mb-4">
            {t('landing.showcase.eyebrow')}
          </Badge>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A]">
            {t('landing.showcase.title')}
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#64748B]">
            {t('landing.showcase.description')}
          </p>
        </RevealSection>

        <RevealSection delay={100} className="mt-10">
          <div
            className="flex flex-wrap justify-center gap-2 mb-6"
            role="tablist"
            aria-label={t('landing.showcase.title')}
          >
            {TABS.map(({ id, icon: Icon, labelKey }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border transition-all duration-150 cursor-pointer ${
                    isActive
                      ? 'bg-[#6366F1] text-white border-[#6366F1] shadow-xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-[#0F172A]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{t(labelKey)}</span>
                </button>
              );
            })}
          </div>

          <div className="max-w-4xl mx-auto">
            {activeTab === 'dashboard' && <HeroPreview compact />}
            {activeTab === 'tasks' && <TasksPreview />}
            {activeTab === 'calendar' && <CalendarPreview />}
            {activeTab === 'notes' && <NotesPreview />}
            {activeTab === 'notifications' && <NotificationsPreview />}
          </div>

          <p className="mt-4 text-center text-xs text-slate-500">
            {t('landing.showcase.demoDisclaimer')}
          </p>
        </RevealSection>
      </div>
    </section>
  );
}
