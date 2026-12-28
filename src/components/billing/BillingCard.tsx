import { DEFAULT_LOCALE, toLocale } from '@/i18n/locales';
import { publicPath } from '@/lib/publicPages';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DetailField } from '@/components/common/DetailField';
import { hasRenewingSubscription, useOrganizationEntitlement } from '@/hooks/useOrganizationEntitlement';
import { openBillingPortal } from '@/lib/billingApi';
import { billingPeriodLabel, planLabel } from '@/lib/billingLabels';
import { useFormat } from '@/hooks/useFormat';

const STATUS_CLASSES = {
  pending: 'bg-slate-100 text-slate-700 hover:bg-slate-100',
  active: 'bg-emerald-100 text-emerald-800 hover:bg-emerald-100',
  past_due: 'bg-red-100 text-red-800 hover:bg-red-100',
} as const;

interface BillingCardProps {
  organizationId: string;
  canEdit: boolean;
}

/** 方案與帳單 in organization settings: plan, usage, and Stripe's billing portal for paid plans. */
export function BillingCard({ organizationId, canEdit }: BillingCardProps) {
  const { t, i18n } = useTranslation('billing');
  const { formatDate } = useFormat();
  const { data: entitlement, isLoading } = useOrganizationEntitlement(organizationId);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (isLoading || !entitlement) return null;
  const paid = entitlement.plan !== 'free';
  const renews = hasRenewingSubscription(entitlement);

  const manage = async () => {
    setOpening(true);
    setError(null);
    try {
      const { url } = await openBillingPortal(organizationId);
      window.location.assign(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('card.portalError'));
      setOpening(false);
    }
  };

  const renewal = entitlement.current_period_end
    ? `${formatDate(entitlement.current_period_end)}${entitlement.cancel_at_period_end ? t('card.endsAsFree') : ''}`
    : '-';

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><CreditCard className="h-5 w-5" aria-hidden="true" />{t('card.title')}</CardTitle>
        <CardDescription>{t('card.description')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <DetailField label={t('planLabel')}>
            <span className="flex items-center gap-2">
              {t('planName', { plan: planLabel(entitlement.plan) })}
              <Badge className={STATUS_CLASSES[entitlement.status]}>{t(`card.status.${entitlement.status}`)}</Badge>
            </span>
          </DetailField>
          <DetailField label={t('periodLabel')}>{entitlement.billing_period ? billingPeriodLabel(entitlement.billing_period) : '-'}</DetailField>
          <DetailField label={t('card.renewal')}>{paid ? renewal : '-'}</DetailField>
          <DetailField label={t('card.members')}>{t('card.membersUsed', { used: entitlement.members, limit: entitlement.max_members })}</DetailField>
          <DetailField label={t('card.queryUsage')}>
            {t('card.queryUsed', { used: entitlement.query_messages_used.toLocaleString('en-US'), limit: entitlement.query_messages_per_month.toLocaleString('en-US') })}
          </DetailField>
        </div>
        {entitlement.status === 'past_due' && (
          <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">{t('card.pastDue')}</p>
        )}
        {canEdit && (
          <div className="flex flex-wrap gap-3">
            {paid ? (
              <Button onClick={manage} disabled={opening}>
                {opening && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {t('card.manage')}
              </Button>
            ) : (
              <Button asChild><Link to={publicPath('/pricing', toLocale(i18n.language) ?? DEFAULT_LOCALE)}>{t('card.upgrade')}</Link></Button>
            )}
          </div>
        )}
        {canEdit && renews && (
          <div className="space-y-1 border-t pt-4 text-sm">
            <button type="button" onClick={manage} disabled={opening} className="font-medium text-red-700 underline underline-offset-2">{t('card.cancel')}</button>
            <p className="text-muted-foreground">{t('card.cancelHint', { date: entitlement.current_period_end ? formatDate(entitlement.current_period_end) : '-' })}</p>
          </div>
        )}
        {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
      </CardContent>
    </Card>
  );
}
