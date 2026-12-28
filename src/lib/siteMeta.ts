import type { Locale } from '../i18n/locales';

/** Public site identity, used for canonical URLs, Open Graph and structured data. */
export const SITE_URL = 'https://qerp.qwizai.com';
export const SITE_NAME = 'QERP';
export const OG_IMAGES: Record<Locale, string> = { 'zh-TW': `${SITE_URL}/og-image.png`, en: `${SITE_URL}/og-image-en.png` };

/** Absolute canonical URL for a path on the production site (never a preview domain). */
export const canonicalUrl = (path: string): string => `${SITE_URL}${path === '/' ? '/' : path.replace(/\/+$/, '')}`;
