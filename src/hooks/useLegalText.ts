import { useTranslation } from 'react-i18next';
import { DEFAULT_LOCALE, toLocale, type Locale } from '@/i18n/locales';

/** Legal texts in the language of a public page, or of the interface when `locale` is not given. */
export const useLegalText = (locale?: Locale) => {
  const { i18n } = useTranslation();
  const language = locale ?? toLocale(i18n.language) ?? DEFAULT_LOCALE;
  const { t } = useTranslation('legal', { lng: language });
  return { t, locale: language };
};
