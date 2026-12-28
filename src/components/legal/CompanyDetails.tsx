import { useLegalText } from '@/hooks/useLegalText';
import type { Locale } from '@/i18n/locales';
import { COMPANY } from '@/lib/companyInfo';
import { cn } from '@/lib/utils';

/** Name, address and contact email of the company that runs QERP. */
export function CompanyDetails({ locale, className }: { locale?: Locale; className?: string }) {
  const { t } = useLegalText(locale);
  return (
    <dl className={cn('grid gap-1 text-sm text-slate-600', className)}>
      <div className="flex flex-wrap gap-x-2"><dt>{t('company.name')}</dt><dd className="text-slate-800">{COMPANY.legalName}</dd></div>
      <div className="flex flex-wrap gap-x-2"><dt>{t('company.address')}</dt><dd className="text-slate-800">{COMPANY.address || t('missing.address')}</dd></div>
      <div className="flex flex-wrap gap-x-2">
        <dt>{t('company.email')}</dt>
        <dd className="text-slate-800">
          {COMPANY.email ? <a href={`mailto:${COMPANY.email}`} className="underline underline-offset-2 hover:text-indigo-600">{COMPANY.email}</a> : t('missing.email')}
        </dd>
      </div>
    </dl>
  );
}
