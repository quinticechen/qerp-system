import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { DEFAULT_LOCALE, type Locale } from './locales';
import enLegal from './resources/en/legal.json';
import enPublic from './resources/en/public.json';
import zhTW from './resources/zh-TW';

// zh-TW is the source language and the fallback for a missing text, so it is always bundled;
// the other languages are downloaded when first used, except the texts of the public pages.
type Resources = Record<string, object>;
const LOADERS: Partial<Record<Locale, () => Promise<Resources>>> = {
  en: async () => (await import('./resources/en')).default,
};

void i18n.use(initReactI18next).init({
  lng: DEFAULT_LOCALE,
  fallbackLng: DEFAULT_LOCALE,
  supportedLngs: [DEFAULT_LOCALE, ...Object.keys(LOADERS)],
  resources: { [DEFAULT_LOCALE]: zhTW, en: { public: enPublic, legal: enLegal } },
  ns: Object.keys(zhTW),
  defaultNS: 'common',
  // React escapes already
  interpolation: { escapeValue: false },
  // Texts are loaded before the language changes, so components never wait
  react: { useSuspense: false },
  // Ready as soon as this module is imported
  initAsync: false,
});

let latestRequest = 0;

/** Show the interface in `locale` once its texts are loaded; when called again meanwhile, the last call wins. */
export const applyLocale = async (locale: Locale): Promise<void> => {
  const request = ++latestRequest;
  const load = LOADERS[locale];
  if (load && !i18n.hasResourceBundle(locale, 'common')) {
    const resources = await load();
    Object.entries(resources).forEach(([namespace, texts]) => i18n.addResourceBundle(locale, namespace, texts));
  }
  if (request !== latestRequest || i18n.language === locale) return;
  await i18n.changeLanguage(locale);
};

export default i18n;
