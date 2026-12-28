import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDate, formatDateTime, formatNumber } from '@/lib/format';

/** The formatting helpers bound to the Interface Locale. */
export const useFormat = () => {
  const { i18n } = useTranslation();
  const locale = i18n.language;
  return useMemo(
    () => ({
      formatDate: (value: string) => formatDate(value, locale),
      formatDateTime: (value: string) => formatDateTime(value, locale),
      formatNumber: (value: number, options?: Intl.NumberFormatOptions) => formatNumber(value, locale, options),
    }),
    [locale],
  );
};
