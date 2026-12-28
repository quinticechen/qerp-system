import { DEFAULT_LOCALE, toLocale } from '@/i18n/locales';
import { publicPath } from '@/lib/publicPages';
import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ConsentCheckbox } from '@/components/legal/ConsentCheckbox';
import { LegalLinks } from '@/components/legal/LegalLinks';
import { SEO } from '@/components/SEO';
import { HomeLogo } from '@/components/home/HomeLogo';
import { useOrganizationContext } from '@/contexts/OrganizationContext';
import { useOrganizationPermissions } from '@/hooks/useOrganizationPermissions';
import { PublicLocaleContext } from '@/hooks/usePublicPage';
import { startCheckout } from '@/lib/billingApi';
import { billingPeriodLabel, billingPeriodUnit, planLabel } from '@/lib/billingLabels';
import { findPlan, formatTwd, isBillingPeriod, isPaidPlanCode } from '@/lib/billingPlans';

/**
 * /checkout?plan=&period=: confirms which organization is subscribing, then hands over to Stripe.
 * Signed-out visitors arrive here after signing in; people without an organization create one first.
 */
const CheckoutPage = () => {
  const { t, i18n } = useTranslation('billing');
  const locale = toLocale(i18n.language) ?? DEFAULT_LOCALE;
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { currentOrganization, hasNoOrganizations, loading } = useOrganizationContext();
  const { hasPermission, loading: permissionsLoading } = useOrganizationPermissions();
  const [submitting, setSubmitting] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [consentMissing, setConsentMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const planCode = searchParams.get('plan');
  const period = searchParams.get('period');
  const here = `${location.pathname}${location.search}`;

  useEffect(() => {
    if (!loading && hasNoOrganizations) navigate(`/create-organization?next=${encodeURIComponent(here)}`, { replace: true });
  }, [loading, hasNoOrganizations, navigate, here]);

  if (!isPaidPlanCode(planCode) || !isBillingPeriod(period)) return <Navigate to={publicPath('/pricing', locale)} replace />;

  const plan = findPlan(planCode);
  const price = plan.prices![period];
  const canPay = hasPermission('canEditSystemSettings');

  const pay = async () => {
    if (!currentOrganization) return;
    if (!agreed) {
      setConsentMissing(true);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const { url } = await startCheckout(currentOrganization.id, planCode, period);
      window.location.assign(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('checkout.error'));
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 text-left">
      <SEO title={t('checkout.title')} description={t('checkout.seoDescription')} noindex />
      <div className="mx-auto max-w-lg">
        <PublicLocaleContext.Provider value={locale}><HomeLogo /></PublicLocaleContext.Provider>
        <div className="mt-8 rounded-2xl bg-white p-7 shadow-sm ring-1 ring-slate-200">
          <h1 className="text-2xl font-bold text-slate-900">{t('checkout.title')}</h1>
          {loading || permissionsLoading || !currentOrganization ? (
            <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-indigo-600" aria-label={t('checkout.loading')} /></div>
          ) : (
            <>
              <dl className="mt-6 space-y-3 text-sm">
                <div className="flex justify-between"><dt className="text-slate-500">{t('checkout.organization')}</dt><dd className="font-medium text-slate-900">{currentOrganization.name}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">{t('planLabel')}</dt><dd className="font-medium text-slate-900">{t('checkout.planSummary', { plan: planLabel(plan.code), members: plan.maxMembers, messages: plan.queryMessagesPerMonth.toLocaleString('en-US') })}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">{t('periodLabel')}</dt><dd className="font-medium text-slate-900">{billingPeriodLabel(period)}</dd></div>
                <div className="flex justify-between border-t border-slate-100 pt-3 text-base"><dt className="text-slate-700">{t('checkout.amount')}</dt><dd className="font-bold text-slate-900">{formatTwd(price)} {billingPeriodUnit(period)}</dd></div>
              </dl>
              <div className="mt-4 space-y-2 text-sm leading-relaxed text-slate-600">
                <p className="font-medium text-slate-800">{t('checkout.renewal', { price: formatTwd(price), period: t(`checkout.every.${period}`) })}</p>
                <p>{t('checkout.fee')}</p>
                <p>{t('checkout.hint')}</p>
              </div>

              {canPay ? (
                <>
                <div className="mt-6"><ConsentCheckbox text="checkout" checked={agreed} onChange={setAgreed} missing={consentMissing} /></div>
                <Button onClick={pay} disabled={submitting} className="mt-5 h-11 w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-base text-white hover:from-blue-700 hover:to-indigo-700">
                  {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {t('checkout.pay')}
                </Button>
                </>
              ) : (
                <p role="alert" className="mt-6 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">{t('checkout.noPermission')}</p>
              )}
              {error && <p role="alert" className="mt-3 text-sm font-medium text-destructive">{error}</p>}
              <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-slate-600">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                {t('checkout.stripeNote')}
              </p>
            </>
          )}
        </div>
        <Link to={publicPath('/pricing', locale)} className="mt-6 block text-center text-sm text-slate-600 hover:text-indigo-600">{t('checkout.back')}</Link>
        <LegalLinks className="mt-4 justify-center" />
      </div>
    </div>
  );
};

export default CheckoutPage;
