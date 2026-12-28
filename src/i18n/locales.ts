// The languages QERP is shown in and the rule that picks one (docs/requirements/MULTI_LANGUAGE.md, CONTEXT.md)

export const SUPPORTED_LOCALES = ['zh-TW', 'en'] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'zh-TW';

// Each language in its own words, so people find theirs in an interface they cannot read
export const LOCALE_NAMES: Record<Locale, string> = { 'zh-TW': '繁體中文', en: 'English' };

export const toLocale = (value: unknown): Locale | null => SUPPORTED_LOCALES.find((locale) => locale === value) ?? null;

// The first browser language QERP supports; any Chinese maps to zh-TW and any English to en
export const matchBrowserLocale = (languages: readonly string[]): Locale | null => {
  for (const language of languages) {
    const base = language.toLowerCase().split('-')[0];
    if (base === 'zh') return 'zh-TW';
    if (base === 'en') return 'en';
  }
  return null;
};

export interface LocaleSources {
  // False until the whole product is translated: everyone gets the default language
  enabled: boolean;
  signedIn: boolean;
  preferredLocale: unknown;
  // Of the current organization; null or undefined when there is none
  organizationLocale: unknown;
  // Last Interface Locale on this device
  deviceLocale: unknown;
  browserLanguages: readonly string[];
}

/** The Interface Locale: Preferred Locale, then Default Locale, then what the device tells us. */
export const resolveLocale = (sources: LocaleSources): Locale => {
  if (!sources.enabled) return DEFAULT_LOCALE;
  if (sources.signedIn) {
    const chosen = toLocale(sources.preferredLocale) ?? toLocale(sources.organizationLocale);
    if (chosen) return chosen;
  }
  return toLocale(sources.deviceLocale) ?? matchBrowserLocale(sources.browserLanguages) ?? DEFAULT_LOCALE;
};
