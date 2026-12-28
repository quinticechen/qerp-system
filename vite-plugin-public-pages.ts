import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import { SUPPORTED_LOCALES, type Locale } from './src/i18n/locales';
import { missingCompanyInfo } from './src/lib/companyInfo';
import { PUBLIC_PATHS, publicPath, type LegalDocument, type PublicPath } from './src/lib/publicPages';
import { OG_IMAGES, SITE_NAME, canonicalUrl } from './src/lib/siteMeta';

// Search engines and link previews that don't run JavaScript read only the HTML file. The app is one
// page, so the build writes a copy of index.html per public page and language with its own tags;
// vercel.json serves them. src/main.tsx removes the tags at startup and SEO takes over.

const MARKER = '<!-- public-page-seo -->';
type PageKey = 'home' | 'pricing' | LegalDocument;
const PAGES: { path: PublicPath; texts: PageKey }[] = PUBLIC_PATHS.map((address) => ({
  path: address,
  texts: address === '/' ? 'home' : (address.slice(1) as PageKey),
}));
const OG_LOCALES: Record<Locale, string> = { 'zh-TW': 'zh_TW', en: 'en_US' };

interface PageTexts {
  title: string;
  description: string;
}

const escapeHtml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const readTexts = (locale: Locale): Record<PageKey, PageTexts> =>
  JSON.parse(fs.readFileSync(path.resolve(__dirname, `src/i18n/resources/${locale}/public.json`), 'utf8')).seo;

export const publicPageTags = (page: (typeof PAGES)[number], locale: Locale): string => {
  const { title, description } = readTexts(locale)[page.texts];
  const url = canonicalUrl(publicPath(page.path, locale));
  const meta = (kind: 'name' | 'property', key: string, content: string) =>
    `<meta data-default-seo ${kind}="${key}" content="${escapeHtml(content)}" />`;
  const alternate = (hreflang: string, target: Locale) =>
    `<link data-default-seo rel="alternate" hreflang="${hreflang}" href="${canonicalUrl(publicPath(page.path, target))}" />`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: SITE_NAME,
    url,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    inLanguage: locale,
    description,
  };
  return [
    `<title>${escapeHtml(title)}</title>`,
    meta('name', 'description', description),
    meta('name', 'robots', 'index, follow'),
    `<link data-default-seo rel="canonical" href="${url}" />`,
    ...SUPPORTED_LOCALES.map((target) => alternate(target, target)),
    alternate('x-default', 'zh-TW'),
    meta('property', 'og:title', title),
    meta('property', 'og:description', description),
    meta('property', 'og:type', 'website'),
    meta('property', 'og:url', url),
    meta('property', 'og:image', OG_IMAGES[locale]),
    meta('property', 'og:image:width', '1200'),
    meta('property', 'og:image:height', '630'),
    meta('property', 'og:site_name', SITE_NAME),
    meta('property', 'og:locale', OG_LOCALES[locale]),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', title),
    meta('name', 'twitter:description', description),
    meta('name', 'twitter:image', OG_IMAGES[locale]),
    `<script data-default-seo type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`,
  ].join('\n    ');
};

export const publicPagesPlugin = (): Plugin => {
  let building = false;
  return {
    name: 'public-pages',
    enforce: 'post',
    configResolved(config) {
      building = config.command === 'build';
      const missing = missingCompanyInfo();
      if (building && process.env.VERCEL_ENV === 'production' && missing.length > 0) {
        throw new Error(`src/lib/companyInfo.ts: fill in ${missing.join(', ')} before going live`);
      }
    },
    // The dev server serves index.html for every address, so it gets the Home page's tags
    transformIndexHtml: (html) => (building ? html : html.replace(MARKER, publicPageTags(PAGES[0], 'zh-TW'))),
    generateBundle(_options, bundle) {
      const index = bundle['index.html'];
      if (index?.type !== 'asset' || !String(index.source).includes(MARKER)) this.error(`index.html has no ${MARKER}`);
      const template = String((index as { source: string | Uint8Array }).source);
      for (const page of PAGES) {
        for (const locale of SUPPORTED_LOCALES) {
          const address = publicPath(page.path, locale);
          const source = template.replace('<html lang="zh-TW">', `<html lang="${locale}">`).replace(MARKER, () => publicPageTags(page, locale));
          // "/" → index.html, "/en/pricing" → en/pricing.html
          if (address === '/') (index as { source: string }).source = source;
          else this.emitFile({ type: 'asset', fileName: `${address.slice(1)}.html`, source });
        }
      }
    },
  };
};
