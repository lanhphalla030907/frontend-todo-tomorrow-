import { CheckCheck, Info, Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge } from '../ui/index.js';
import { RevealSection } from './RevealSection.jsx';

const STEP_KEYS = ['s1', 's2', 's3', 's4', 's5', 's6'];

export function TelegramSection() {
  const { t } = useTranslation();

  return (
    <section
      id="telegram"
      className="py-20 sm:py-24 bg-white border-y border-slate-200/80"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <RevealSection className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Copy + 6 steps */}
          <div>
            <Badge tone="indigo" className="mb-4">
              {t('landing.telegram.eyebrow')}
            </Badge>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A]">
              {t('landing.telegram.title')}
            </h2>
            <p className="mt-4 text-sm sm:text-base text-[#64748B] leading-relaxed">
              {t('landing.telegram.description')}
            </p>

            <ol className="mt-7 space-y-3">
              {STEP_KEYS.map((key, index) => (
                <li key={key} className="flex items-start gap-3">
                  <span className="h-6 w-6 rounded-full bg-[#EEF2FF] text-[#4F46E5] border border-[#C7D2FE]/70 text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                    {index + 1}
                  </span>
                  <span className="text-sm text-[#0F172A] leading-relaxed">
                    {t(`landing.telegram.steps.${key}`)}
                  </span>
                </li>
              ))}
            </ol>

            <p className="mt-6 inline-flex items-start gap-2 rounded-xl bg-[#F8FAFC] border border-slate-200/80 px-3.5 py-2.5 text-xs text-slate-600">
              <Info className="h-4 w-4 text-[#6366F1] shrink-0 mt-0.5" />
              <span>{t('landing.telegram.note')}</span>
            </p>
          </div>

          {/* Telegram message preview card */}
          <div className="flex justify-center lg:justify-end">
            <div className="w-full max-w-md rounded-2xl border border-slate-200/90 bg-[#F1F5F9] shadow-[0_20px_50px_-18px_rgba(15,23,42,0.14)] overflow-hidden">
              {/* Chat header */}
              <div className="bg-white border-b border-slate-200 px-4 py-3 flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-[#6366F1] text-white flex items-center justify-center shadow-xs shrink-0">
                  <Send className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0F172A] truncate">
                    {t('landing.telegram.mock.botName')}
                  </p>
                  <p className="text-xs text-slate-500 truncate">
                    {t('landing.telegram.mock.botSubtitle')}
                  </p>
                </div>
              </div>

              {/* Chat body */}
              <div className="p-5 sm:p-6 bg-gradient-to-b from-[#EEF2FF]/70 via-[#F8FAFC] to-[#EEF2FF]/40">
                <div className="max-w-[92%] rounded-2xl rounded-tl-sm bg-white border border-slate-200/80 shadow-xs p-4 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-[#6366F1]" />
                    <p className="text-sm font-semibold text-[#0F172A]">
                      {t('landing.telegram.mock.title')}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/70 px-3 py-2">
                    <p className="text-xs text-slate-500">
                      {t('landing.telegram.mock.taskLabel')}
                    </p>
                    <p className="text-sm font-medium text-[#0F172A]">
                      {t('landing.telegram.mock.taskName')}
                    </p>
                  </div>

                  <p className="text-sm text-slate-600 leading-relaxed">
                    {t('landing.telegram.mock.message')}
                  </p>

                  <p className="text-xs font-medium text-[#4F46E5]">
                    {t('landing.telegram.mock.footer')}
                  </p>

                  <div className="flex items-center justify-end gap-1 pt-0.5 text-[11px] text-slate-400">
                    <span>{t('landing.telegram.mock.time')}</span>
                    <CheckCheck className="h-3.5 w-3.5 text-[#6366F1]" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </RevealSection>
      </div>
    </section>
  );
}
