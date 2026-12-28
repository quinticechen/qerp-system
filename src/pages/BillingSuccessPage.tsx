import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SEO } from '@/components/SEO';
import { HomeLogo } from '@/components/home/HomeLogo';
import { useOrganizationContext } from '@/contexts/OrganizationContext';
import { useOrganizationEntitlement } from '@/hooks/useOrganizationEntitlement';
import { PublicLocaleContext } from '@/hooks/usePublicPage';
import { DEFAULT_LOCALE, toLocale } from '@/i18n/locales';
import { planLabel } from '@/lib/billingLabels';

/** How long to wait for Stripe's webhook before suggesting a refresh. */
const WAIT_MS = 60_000;

/** /billing/success: Stripe returns here; the organization is activated once the webhook lands. */
const BillingSuccessPage = () => {
  const { t, i18n } = useTranslation('billing');
  const { currentOrganization } = useOrganizationContext();
  const [timedOut, setTimedOut] = useState(false);
  const { data: entitlement } = useOrganizationEntitlement(currentOrganization?.id, { refetchInterval: timedOut ? false : 2000 });
  const activated = !!entitlement && entitlement.plan !== 'free' && entitlement.status === 'active';

  useEffect(() => {
    const timer = window.setTimeout(() => setTimedOut(true), WAIT_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 text-left">
      <SEO title={t('success.seoTitle')} description={t('success.seoDescription')} noindex />
      <div className="mx-auto max-w-lg">
        <PublicLocaleContext.Provider value={toLocale(i18n.language) ?? DEFAULT_LOCALE}><HomeLogo /></PublicLocaleContext.Provider>
        <div className="mt-8 rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200" role="status">
          {activated ? (
            <>
              <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" aria-hidden="true" />
              <h1 className="mt-4 text-2xl font-bold text-slate-900">{t('success.activatedTitle')}</h1>
              <p className="mt-3 text-slate-600">
                {t('success.activated', { organization: currentOrganization?.name, plan: planLabel(entitlement.plan), count: entitlement.max_members })}
              </p>
              <Button asChild className="mt-6 h-11 bg-gradient-to-r from-blue-600 to-indigo-600 px-8 text-white hover:from-blue-700 hover:to-indigo-700">
                <Link to="/dashboard">{t('success.start')}</Link>
              </Button>
            </>
          ) : timedOut ? (
            <>
              <h1 className="text-2xl font-bold text-slate-900">{t('success.slowTitle')}</h1>
              <p className="mt-3 text-slate-600">{t('success.slow')}</p>
              <Button variant="outline" className="mt-6" onClick={() => window.location.reload()}>{t('success.refresh')}</Button>
            </>
          ) : (
            <>
              <Loader2 className="mx-auto h-10 w-10 animate-spin text-indigo-600" aria-hidden="true" />
              <h1 className="mt-4 text-2xl font-bold text-slate-900">{t('success.pendingTitle')}</h1>
              <p className="mt-3 text-slate-600">{t('success.pending')}</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default BillingSuccessPage;
