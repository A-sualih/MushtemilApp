import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { I18nManager } from 'react-native';
import en from './locales/en.json';
import am from './locales/am.json';
import ar from './locales/ar.json';

export const SUPPORTED_LANGUAGES = [
  { code: 'am', label: 'አማርኛ', rtl: false },
  { code: 'ar', label: 'العربية', rtl: true },
  { code: 'en', label: 'English', rtl: false },
];

export function initI18n(initialLanguage = 'am') {
  if (!i18n.isInitialized) {
    i18n.use(initReactI18next).init({
      resources: {
        en: { translation: en },
        am: { translation: am },
        ar: { translation: ar },
      },
      lng: initialLanguage,
      fallbackLng: 'en',
      interpolation: {
        escapeValue: false,
      },
    });
  }
  return i18n;
}

export function applyLanguageDirection(langCode) {
  const shouldBeRtl = langCode === 'ar';
  if (I18nManager.isRTL !== shouldBeRtl) {
    I18nManager.allowRTL(shouldBeRtl);
    I18nManager.forceRTL(shouldBeRtl);
  }
  i18n.changeLanguage(langCode);
}

/**
 * Picks localized field (e.g., name_am, name_ar, name_en) based on active language.
 */
export function pickLocalizedField(item, baseKey, lang) {
  if (!item) return '';
  const suffix = lang === 'ar' ? '_ar' : lang === 'en' ? '_en' : '_am';
  return item[`${baseKey}${suffix}`] || item[`${baseKey}_am`] || item[`${baseKey}_en`] || '';
}

export default i18n;
