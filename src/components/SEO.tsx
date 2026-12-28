import React from 'react';
import { useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useTranslation } from 'react-i18next';
import { DEFAULT_LOCALE, SUPPORTED_LOCALES, toLocale, type Locale } from '@/i18n/locales';
import { publicPath, type PublicPath } from '@/lib/publicPages';
import { OG_IMAGES, SITE_NAME, canonicalUrl } from '@/lib/siteMeta';

interface SEOProps {
  /** Page name; shown as "<title> | QERP" unless `fullTitle` is given. */
  title: string;
  description: string;
  keywords?: string;
  /** Replaces the whole <title>, e.g. on the Home page. */
  fullTitle?: string;
  /** Path to canonicalize to; defaults to the current path. */
  canonicalPath?: string;
  /** The page has one address per language: link them, and canonicalize to the one of `locale`. */
  publicPage?: PublicPath;
  ogImage?: string;
  ogType?: string;
  /** Keep the page out of search results (signed-in app pages). */
  noindex?: boolean;
  /** Set on the public pages, whose address gives the language; other pages follow the interface. */
  locale?: Locale;
  /** Structured data objects, each rendered as an application/ld+json script. */
  jsonLd?: Record<string, unknown>[];
}

export const SEO: React.FC<SEOProps> = ({
  title,
  description,
  keywords,
  fullTitle,
  canonicalPath,
  publicPage,
  ogImage,
  ogType = 'website',
  noindex = false,
  locale,
  jsonLd = [],
}) => {
  const { i18n } = useTranslation();
  const { pathname } = useLocation();
  const pageTitle = fullTitle ?? `${title} | ${SITE_NAME}`;
  const pageLocale = locale ?? toLocale(i18n.language) ?? DEFAULT_LOCALE;
  const url = canonicalUrl(publicPage ? publicPath(publicPage, pageLocale) : canonicalPath ?? pathname);
  const image = ogImage ?? OG_IMAGES[pageLocale];
  const alternates = publicPage
    ? [...SUPPORTED_LOCALES.map((option) => [option, canonicalUrl(publicPath(publicPage, option))]), ['x-default', canonicalUrl(publicPage)]]
    : [[DEFAULT_LOCALE, url], ['x-default', url]];

  return (
    <Helmet>
      {/* LocaleProvider sets the language of every other page */}
      {locale && <html lang={locale} />}
      <title>{pageTitle}</title>
      <meta name="description" content={description} />
      {keywords && <meta name="keywords" content={keywords} />}
      <meta name="robots" content={noindex ? 'noindex, nofollow' : 'index, follow'} />
      <link rel="canonical" href={url} />
      {alternates.map(([language, href]) => (
        <link key={language} rel="alternate" hrefLang={language} href={href} />
      ))}

      <meta property="og:title" content={pageTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content={ogType} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={image} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content={pageLocale === 'en' ? 'en_US' : 'zh_TW'} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={pageTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />

      {jsonLd.map((data, index) => (
        <script key={index} type="application/ld+json">{JSON.stringify(data)}</script>
      ))}
    </Helmet>
  );
};
