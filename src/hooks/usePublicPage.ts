import { createContext, useContext, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { DEFAULT_LOCALE, type Locale } from '@/i18n/locales';
import { publicPath, type PublicPath } from '@/lib/publicPages';

/** The language of a public page, given by its address and not by the Interface Locale. */
export const PublicLocaleContext = createContext<Locale>(DEFAULT_LOCALE);

/** Texts, language and links of the public page this component is on. */
export const usePublicPage = () => {
  const locale = useContext(PublicLocaleContext);
  const { t } = useTranslation('public', { lng: locale });
  return useMemo(() => ({ t, locale, path: (path: PublicPath) => publicPath(path, locale) }), [t, locale]);
};
