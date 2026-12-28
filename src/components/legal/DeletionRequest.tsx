import { useLegalText } from '@/hooks/useLegalText';
import { COMPANY } from '@/lib/companyInfo';

/** In the account settings: asks for the account and personal data to be deleted, by email. */
export function DeletionRequest({ email }: { email: string }) {
  const { t } = useLegalText();
  const query = `subject=${encodeURIComponent(t('deletion.subject'))}&body=${encodeURIComponent(t('deletion.message', { email }))}`;
  return (
    <section className="space-y-1.5 text-sm">
      <h3 className="text-sm font-semibold">{t('deletion.title')}</h3>
      <p className="text-muted-foreground">{t('deletion.body')}</p>
      <p className="text-muted-foreground">{t('deletion.contact', { email: COMPANY.email || t('missing.email') })}</p>
      {COMPANY.email && (
        <a href={`mailto:${COMPANY.email}?${query}`} className="inline-block font-medium text-red-700 underline underline-offset-2">{t('deletion.action')}</a>
      )}
    </section>
  );
}
