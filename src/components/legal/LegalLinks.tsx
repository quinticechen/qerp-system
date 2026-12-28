import { Link } from 'react-router-dom';
import { useLegalText } from '@/hooks/useLegalText';
import type { Locale } from '@/i18n/locales';
import { LEGAL_DOCUMENTS, publicPath } from '@/lib/publicPages';
import { cn } from '@/lib/utils';

/** Links to the privacy policy, terms, refund and cookie policies. */
export function LegalLinks({ locale, className }: { locale?: Locale; className?: string }) {
  const { t, locale: language } = useLegalText(locale);
  return (
    <nav aria-label={t('label')} className={cn('flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600', className)}>
      {LEGAL_DOCUMENTS.map((document) => (
        <Link key={document} to={publicPath(`/${document}`, language)} className="hover:text-indigo-600">{t(`nav.${document}`)}</Link>
      ))}
    </nav>
  );
}
