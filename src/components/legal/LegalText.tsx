import type { ReactNode } from 'react';
import { Trans } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useLegalText } from '@/hooks/useLegalText';
import type { Locale } from '@/i18n/locales';
import { publicPath, type LegalDocument } from '@/lib/publicPages';

interface LegalTextProps {
  text: 'account' | 'trial' | 'checkout' | 'google';
  locale?: Locale;
}

/** A consent sentence with links to the documents it names; they open in a new tab so a form keeps its input. */
export function LegalText({ text, locale }: LegalTextProps) {
  const { t, locale: language } = useLegalText(locale);
  const link = (document: LegalDocument, children?: ReactNode) => (
    <Link to={publicPath(`/${document}`, language)} target="_blank" className="font-medium text-indigo-700 underline underline-offset-2">{children}</Link>
  );
  return (
    <Trans
      t={t}
      i18nKey={`consent.${text}`}
      components={{ terms: link('terms'), privacy: link('privacy'), refund: link('refund') }}
    />
  );
}
