import i18n from '@/i18n';
import type { BillingPeriod, PlanCode } from '@/lib/billingPlans';

// Plan wording inside the app, in the Interface Locale. The public pricing page stays in Chinese and
// keeps using the texts in billingPlans.ts.

export const planLabel = (plan: PlanCode): string => i18n.t(`billing:plan.${plan}`);
export const billingPeriodLabel = (period: BillingPeriod): string => i18n.t(`billing:period.${period}`);
export const billingPeriodUnit = (period: BillingPeriod): string => i18n.t(`billing:periodUnit.${period}`);
