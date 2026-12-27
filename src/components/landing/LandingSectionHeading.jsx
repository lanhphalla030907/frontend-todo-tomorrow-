import { useTranslation } from 'react-i18next';
import { Badge } from '../ui/index.js';
import { RevealSection } from './RevealSection.jsx';

export function LandingSectionHeading({
  eyebrowKey,
  titleKey,
  descriptionKey,
  centered = true,
  className = '',
}) {
  const { t } = useTranslation();

  return (
    <RevealSection
      className={`${centered ? 'text-center max-w-3xl mx-auto' : 'max-w-2xl'} ${className}`}
    >
      <Badge tone="indigo" className="mb-4">
        {t(eyebrowKey)}
      </Badge>
      <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A]">
        {t(titleKey)}
      </h2>
      <p className="mt-3 text-sm sm:text-base text-[#64748B] leading-relaxed">
        {t(descriptionKey)}
      </p>
    </RevealSection>
  );
}
