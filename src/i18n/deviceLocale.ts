import { MULTI_LANGUAGE_ENABLED } from '@/lib/appEnvironment';
import { resolveLocale, type Locale } from './locales';

// The last Interface Locale on this device: used before sign-in and while settings load, never instead of them
const STORAGE_KEY = 'interfaceLocale';

export const readDeviceLocale = (): string | null => {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};

export const saveDeviceLocale = (locale: Locale): void => {
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // Storage can be blocked; the language is then resolved again on the next visit
  }
};

export const initialLocale = (): Locale =>
  resolveLocale({
    enabled: MULTI_LANGUAGE_ENABLED,
    signedIn: false,
    preferredLocale: null,
    organizationLocale: null,
    deviceLocale: readDeviceLocale(),
    browserLanguages: navigator.languages,
  });
