import { useId } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { useLegalText } from '@/hooks/useLegalText';
import type { Locale } from '@/i18n/locales';
import { LegalText } from './LegalText';

interface ConsentCheckboxProps {
  text: 'account' | 'trial' | 'checkout';
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** The person tried to continue without agreeing. */
  missing: boolean;
  locale?: Locale;
}

/** Agreement to the legal documents. Never ticked in advance. */
export function ConsentCheckbox({ text, checked, onChange, missing, locale }: ConsentCheckboxProps) {
  const id = useId();
  const { t } = useLegalText(locale);
  const showError = missing && !checked;
  return (
    <div className="text-left">
      <div className="flex items-start gap-2.5">
        <Checkbox
          id={id}
          checked={checked}
          onCheckedChange={(value) => onChange(value === true)}
          aria-required="true"
          aria-invalid={showError}
          aria-describedby={showError ? `${id}-error` : undefined}
          className="mt-0.5"
        />
        <label htmlFor={id} className="text-sm leading-relaxed text-slate-700"><LegalText text={text} locale={locale} /></label>
      </div>
      {showError && <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm font-medium text-destructive">{t('consent.required')}</p>}
    </div>
  );
}
