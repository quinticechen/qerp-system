// Dates and numbers written the way the Interface Locale writes them. The time zone is an operating
// setting, not a language: every member sees Taiwan time (docs/requirements/MULTI_LANGUAGE.md).
const TIME_ZONE = 'Asia/Taipei';
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** A date column (YYYY-MM-DD) or the Taiwan date of a timestamp. */
export const formatDate = (value: string, locale: string): string =>
  // A date without a time is parsed as UTC midnight; formatting it in UTC keeps the day
  new Date(value).toLocaleDateString(locale, { timeZone: DATE_ONLY.test(value) ? 'UTC' : TIME_ZONE });

export const formatDateTime = (value: string, locale: string): string =>
  new Date(value).toLocaleString(locale, { timeZone: TIME_ZONE });

export const formatNumber = (value: number, locale: string, options?: Intl.NumberFormatOptions): string =>
  value.toLocaleString(locale, options);
