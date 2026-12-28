import { useState } from 'react';
import type { TFunction } from 'i18next';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { SEO } from '@/components/SEO';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { HomeHeader } from '@/components/home/HomeHeader';
import { HomeFooter } from '@/components/home/HomeFooter';
import { TrialRequestDialog } from '@/components/home/TrialRequestDialog';
import { PricingPlanCard } from '@/components/pricing/PricingPlanCard';
import { PublicLocaleContext, usePublicPage } from '@/hooks/usePublicPage';
import { DEFAULT_LOCALE, toLocale, type Locale } from '@/i18n/locales';
import { BILLING_PERIODS, PLANS, periodSavingsPercent, type BillingPeriod } from '@/lib/billingPlans';
import { publicPath } from '@/lib/publicPages';
import { SITE_NAME, canonicalUrl } from '@/lib/siteMeta';

const pricingJsonLd = (t: TFunction<'public'>, locale: Locale): Record<string, unknown>[] => [
  {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: SITE_NAME,
    url: canonicalUrl(publicPath('/pricing', locale)),
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    inLanguage: locale,
    offers: PLANS.flatMap((plan) => {
      const name = t(`pricing.plans.${plan.code}.name`);
      const { prices } = plan;
      if (!prices) return [{ '@type': 'Offer', name: `${SITE_NAME} ${t('pricing.planLabel', { plan: name })}`, price: '0', priceCurrency: 'TWD' }];
      return BILLING_PERIODS.map((period) => ({
        '@type': 'Offer',
        name: t('seo.offerPlan', { plan: name, period: t(`pricing.periods.${period}`) }),
        price: String(prices[period]),
        priceCurrency: 'TWD',
      }));
    }),
  },
];

const NOTES = ['currency', 'payment', 'free'] as const;

const PricingContent = () => {
  const { t, locale } = usePublicPage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [period, setPeriod] = useState<BillingPeriod>('month');
  const [trialOpen, setTrialOpen] = useState(false);
  const canceled = searchParams.get('canceled') === '1';

  return (
    <div className="min-h-screen bg-slate-50 text-left text-slate-900">
      <SEO
        publicPage="/pricing"
        locale={locale}
        title={t('seo.pricing.title')}
        fullTitle={t('seo.pricing.title')}
        description={t('seo.pricing.description')}
        keywords={t('seo.pricing.keywords')}
        jsonLd={pricingJsonLd(t, locale)}
      />
      <HomeHeader page="/pricing" />
      <main id="main" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-balance text-4xl font-bold text-slate-900 sm:text-5xl">{t('pricing.title')}</h1>
          <p className="mt-4 text-lg text-slate-600">{t('pricing.body')}</p>
        </div>

        {canceled && (
          <p role="status" className="mx-auto mt-8 max-w-xl rounded-lg bg-amber-50 px-4 py-3 text-center text-sm text-amber-800">
            {t('pricing.canceled')}
          </p>
        )}

        <div className="mt-10 flex justify-center">
          <ToggleGroup
            type="single"
            value={period}
            onValueChange={(value) => value && setPeriod(value as BillingPeriod)}
            aria-label={t('pricing.period')}
            className="flex-wrap rounded-3xl bg-white p-1 shadow-sm ring-1 ring-slate-200 sm:rounded-full"
          >
            {BILLING_PERIODS.map((value) => (
              <ToggleGroupItem
                key={value}
                value={value}
                className="whitespace-nowrap rounded-full px-4 data-[state=on]:bg-indigo-600 data-[state=on]:text-white sm:px-5"
              >
                {t(`pricing.periods.${value}`)}
                {periodSavingsPercent(value) > 0 && (
                  <span className="ml-1.5 rounded-full bg-emerald-100 px-1.5 py-0.5 text-xs font-semibold text-emerald-700">
                    {t('pricing.save', { percent: periodSavingsPercent(value) })}
                  </span>
                )}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-3">
          {PLANS.map((plan) => (
            <PricingPlanCard
              key={plan.code}
              plan={plan}
              period={period}
              onSelect={() => (plan.prices ? navigate(`/checkout?plan=${plan.code}&period=${period}`) : setTrialOpen(true))}
            />
          ))}
        </div>

        <ul className="mx-auto mt-12 max-w-3xl list-disc space-y-2 pl-5 text-sm text-slate-500">
          {NOTES.map((note) => <li key={note}>{t(`pricing.notes.${note}`)}</li>)}
        </ul>
      </main>
      <HomeFooter />
      <TrialRequestDialog open={trialOpen} onOpenChange={setTrialOpen} />
    </div>
  );
};

/**
 * /pricing in Chinese, /en/pricing in English: free (contact us) and two paid plans, each monthly,
 * yearly or every two years.
 */
const PricingPage = ({ locale = DEFAULT_LOCALE }: { locale?: Locale }) => {
  const { i18n } = useTranslation();
  const [searchParams] = useSearchParams();
  const interfaceLocale = toLocale(i18n.language) ?? DEFAULT_LOCALE;

  // Stripe always returns to /pricing; continue in the language the member was paying in
  if (searchParams.get('canceled') === '1' && locale === DEFAULT_LOCALE && interfaceLocale !== locale) {
    return <Navigate to={`${publicPath('/pricing', interfaceLocale)}?canceled=1`} replace />;
  }
  return (
    <PublicLocaleContext.Provider value={locale}>
      <PricingContent />
    </PublicLocaleContext.Provider>
  );
};

export default PricingPage;
