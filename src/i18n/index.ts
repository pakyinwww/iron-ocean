import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { en } from './locales/en';
import { zhHant } from './locales/zh-Hant';

export const LANG_STORAGE_KEY = 'iron_ocean_lang';

export type SupportedLanguage = 'zh-Hant' | 'en';

export const SUPPORTED_LANGUAGES: Array<{ code: SupportedLanguage; label: string }> = [
  { code: 'zh-Hant', label: '繁中' },
  { code: 'en', label: 'EN' },
];

function detectInitialLanguage(): SupportedLanguage {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'en' || saved === 'zh-Hant') {
        return saved;
      }
    }
    if (typeof navigator !== 'undefined' && navigator.language) {
      if (navigator.language.toLowerCase().startsWith('en')) {
        return 'en';
      }
    }
  } catch {
    // Ignore storage access errors in restricted/headless environments
  }
  return 'zh-Hant';
}

function syncDocumentMetadata(lang: string) {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang;
  const pageTitle = i18n.t('app.pageTitle');
  if (pageTitle && pageTitle !== 'app.pageTitle') {
    document.title = pageTitle;
  }
}

const initialLanguage = detectInitialLanguage();

void i18n.use(initReactI18next).init({
  resources: {
    'zh-Hant': { translation: zhHant },
    en: { translation: en },
  },
  lng: initialLanguage,
  fallbackLng: 'zh-Hant',
  interpolation: {
    escapeValue: false,
  },
});

syncDocumentMetadata(initialLanguage);

i18n.on('languageChanged', (lng) => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(LANG_STORAGE_KEY, lng);
    }
  } catch {
    // Ignore storage errors
  }
  syncDocumentMetadata(lng);
});

export function setLanguage(lang: SupportedLanguage): void {
  void i18n.changeLanguage(lang);
}

export default i18n;
