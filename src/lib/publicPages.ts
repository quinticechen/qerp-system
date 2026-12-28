import { DEFAULT_LOCALE, type Locale } from '../i18n/locales';

// The public pages have one address per language: zh-TW at the root, English under /en.
export type PublicPath = '/' | '/pricing';

export const publicPath = (path: PublicPath, locale: Locale): string => {
  if (locale === DEFAULT_LOCALE) return path;
  return path === '/' ? `/${locale}` : `/${locale}${path}`;
};
