import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import enTranslation from './locales/en/translation.json';
import kmTranslation from './locales/km/translation.json';

export const SUPPORTED_LANGUAGES = ['en', 'km'];
export const DEFAULT_LANGUAGE = 'en';
export const LANGUAGE_STORAGE_KEY = 'i18nextLng';

function normalizeLanguage(lng) {
  if (!lng || typeof lng !== 'string') return DEFAULT_LANGUAGE;
  const base = lng.toLowerCase().split('-')[0];
  return SUPPORTED_LANGUAGES.includes(base) ? base : DEFAULT_LANGUAGE;
}

function applyDocumentLanguage(lng) {
  if (typeof document === 'undefined') return;
  const normalized = normalizeLanguage(lng);
  document.documentElement.lang = normalized;
  document.title = i18n.t('app.documentTitle', { lng: normalized });
}

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: enTranslation },
      km: { translation: kmTranslation },
    },
    fallbackLng: DEFAULT_LANGUAGE,
    supportedLngs: SUPPORTED_LANGUAGES,
    nonExplicitSupportedLngs: true,
    load: 'languageOnly',
    interpolation: {
      escapeValue: false,
    },
    detection: {
      // Only read persisted user preference; first-time users default to English.
      order: ['localStorage'],
      lookupLocalStorage: LANGUAGE_STORAGE_KEY,
      caches: ['localStorage'],
    },
    react: {
      useSuspense: false,
    },
  });

// Ensure language stays normalized to supported values.
const initialLanguage = normalizeLanguage(i18n.language);
if (i18n.language !== initialLanguage) {
  i18n.changeLanguage(initialLanguage);
}

applyDocumentLanguage(initialLanguage);

i18n.on('languageChanged', (lng) => {
  applyDocumentLanguage(lng);
});

export default i18n;
