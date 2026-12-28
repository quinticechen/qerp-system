import type { TFunction } from 'i18next';
import { Boxes, ClipboardList, Factory, History, LayoutDashboard, PackageCheck, Palette, ShieldCheck, Truck, Users } from 'lucide-react';
import type { Locale } from '@/i18n/locales';
import { publicPath } from '@/lib/publicPages';
import { SITE_NAME, SITE_URL, canonicalUrl } from '@/lib/siteMeta';

// Order and icons of what the Home page lists; the texts are in src/i18n/resources/<locale>/public.json

/** Section anchors used by the header and footer links. */
export const HOME_SECTIONS = ['flow', 'query', 'features', 'faq'] as const;

export const FLOW_STEPS = [
  { key: 'order', icon: ClipboardList },
  { key: 'purchase', icon: Factory },
  { key: 'receive', icon: PackageCheck },
  { key: 'ship', icon: Truck },
] as const;
export type FlowStep = (typeof FLOW_STEPS)[number]['key'];

export const FEATURES = [
  { key: 'stock', icon: Boxes },
  { key: 'colors', icon: Palette },
  { key: 'dashboard', icon: LayoutDashboard },
  { key: 'history', icon: History },
  { key: 'teams', icon: Users },
  { key: 'isolation', icon: ShieldCheck },
] as const;

export const ROLES = ['owner', 'admin', 'editor', 'viewer'] as const;
export const FAQS = ['who', 'start', 'language', 'ai', 'access', 'privacy', 'deleted'] as const;

/**
 * Time to process one order, reported by the user on 2026-12-28 (docs/requirements/HOME_PAGE.md).
 * The saving is worked out from the shorter "before", so it is never overstated.
 */
export const ORDER_MINUTES = { before: 5 * 60, after: 30 };
export const ORDER_TIME_SAVED_PERCENT = Math.floor((1 - ORDER_MINUTES.after / ORDER_MINUTES.before) * 100);

/** Structured data for the Home page (schema.org). */
export const homeJsonLd = (t: TFunction<'public'>, locale: Locale): Record<string, unknown>[] => {
  const url = canonicalUrl(publicPath('/', locale));
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: SITE_NAME,
      url,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      inLanguage: locale,
      description: t('seo.home.description'),
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'TWD', description: t('seo.offerFree') },
    },
    { '@context': 'https://schema.org', '@type': 'Organization', name: SITE_NAME, url: `${SITE_URL}/` },
    { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, url, inLanguage: locale },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      inLanguage: locale,
      mainEntity: FAQS.map((key) => ({
        '@type': 'Question',
        name: t(`faq.items.${key}.question`),
        acceptedAnswer: { '@type': 'Answer', text: t(`faq.items.${key}.answer`) },
      })),
    },
  ];
};
