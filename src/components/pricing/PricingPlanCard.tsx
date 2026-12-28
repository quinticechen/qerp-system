import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { usePublicPage } from '@/hooks/usePublicPage';
import {
  formatTwd,
  monthlyEquivalent,
  savingsAmount,
  savingsPercent,
  type BillingPeriod,
  type PlanDefinition,
} from '@/lib/billingPlans';

interface PricingPlanCardProps {
  plan: PlanDefinition;
  period: BillingPeriod;
  onSelect: () => void;
}

export function PricingPlanCard({ plan, period, onSelect }: PricingPlanCardProps) {
  const { t } = usePublicPage();
  const name = t(`pricing.plans.${plan.code}.name`);
  const price = plan.prices?.[period];
  const highlighted = plan.highlighted === true;
  const included = [
    t('pricing.members', { max: plan.maxMembers }),
    t('pricing.messages', { max: plan.queryMessagesPerMonth.toLocaleString('en-US') }),
    t('pricing.includes.flow'),
    t('pricing.includes.records'),
    t('pricing.includes.roles'),
    t(price === undefined ? 'pricing.activatedFree' : 'pricing.activatedPaid'),
  ];

  return (
    <article
      aria-label={t('pricing.planLabel', { plan: name })}
      className={`relative flex flex-col rounded-2xl bg-white p-7 text-left shadow-sm ${highlighted ? 'ring-2 ring-indigo-600 shadow-xl shadow-indigo-500/10' : 'ring-1 ring-slate-200'}`}
    >
      {highlighted && (
        <Badge className="absolute -top-3 left-7 bg-indigo-600 text-white hover:bg-indigo-600">{t('pricing.recommended')}</Badge>
      )}
      <h2 className="text-xl font-semibold text-slate-900">{name}</h2>
      <p className="mt-1 text-sm text-slate-500">{t(`pricing.plans.${plan.code}.tagline`)}</p>

      <div className="mt-6 min-h-[88px] lg:min-h-[116px]">
        {price === undefined ? (
          <>
            <p className="text-4xl font-bold text-slate-900">{formatTwd(0)}</p>
            <p className="mt-2 text-sm text-slate-500">{t('pricing.freeHint')}</p>
          </>
        ) : (
          <>
            <p className="flex flex-wrap items-baseline gap-x-2 text-4xl font-bold text-slate-900">
              <span>
                {formatTwd(price)}
                <span className="ml-1 text-base font-normal text-slate-500">{t(`pricing.units.${period}`)}</span>
              </span>
              {period !== 'month' && plan.prices && (
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-sm font-semibold text-emerald-700">
                  {t('pricing.save', { percent: savingsPercent(plan.prices, period) })}
                </span>
              )}
            </p>
            <p className="mt-2 text-sm text-slate-500">
              {period === 'month' || !plan.prices
                ? t('pricing.monthlyHint')
                : t('pricing.equivalent', { monthly: formatTwd(monthlyEquivalent(price, period)), saved: formatTwd(savingsAmount(plan.prices, period)) })}
            </p>
          </>
        )}
      </div>

      <Button
        onClick={onSelect}
        variant={highlighted ? 'default' : 'outline'}
        className={`mt-6 h-11 w-full text-base ${highlighted ? 'bg-indigo-600 text-white hover:bg-indigo-700' : ''}`}
      >
        {price === undefined ? t('pricing.chooseFree') : t('pricing.choose', { plan: name })}
      </Button>

      <ul className="mt-7 space-y-3 text-sm text-slate-700">
        {included.map((item) => (
          <li key={item} className="flex gap-2"><Check className="h-5 w-5 shrink-0 text-indigo-600" aria-hidden="true" />{item}</li>
        ))}
      </ul>
    </article>
  );
}
