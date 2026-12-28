import { DEFAULT_LOCALE, SUPPORTED_LOCALES, type Locale } from '../i18n/locales';

export const LEGAL_DOCUMENTS = ['privacy', 'terms', 'refund', 'cookies'] as const;
export type LegalDocument = (typeof LEGAL_DOCUMENTS)[number];

// The public pages have one address per language: zh-TW at the root, English under /en.
export type PublicPath = '/' | '/pricing' | `/${LegalDocument}`;
export const PUBLIC_PATHS: PublicPath[] = ['/', '/pricing', ...LEGAL_DOCUMENTS.map((name) => `/${name}` as const)];

export const publicPath = (path: PublicPath, locale: Locale): string => {
  if (locale === DEFAULT_LOCALE) return path;
  return path === '/' ? `/${locale}` : `/${locale}${path}`;
};

/** The language of a public page's address, or null for any other page. */
export const publicPageLocale = (pathname: string): Locale | null =>
  SUPPORTED_LOCALES.find((locale) => PUBLIC_PATHS.some((path) => publicPath(path, locale) === pathname)) ?? null;
