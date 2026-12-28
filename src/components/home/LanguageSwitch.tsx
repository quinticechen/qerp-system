import { Link } from 'react-router-dom';
import { applyLocale } from '@/i18n';
import { saveDeviceLocale } from '@/i18n/deviceLocale';
import { LOCALE_NAMES, LOCALE_SHORT_NAMES, SUPPORTED_LOCALES, type Locale } from '@/i18n/locales';
import { usePublicPage } from '@/hooks/usePublicPage';
import { publicPath, type PublicPath } from '@/lib/publicPages';
import { hasStoredSession } from '@/lib/storedSession';
import { cn } from '@/lib/utils';

/** Links to the same page in each language. */
export function LanguageSwitch({ page }: { page: PublicPath }) {
  const { t, locale } = usePublicPage();

  // The sign-in page follows the choice; a signed-in member keeps the language of their settings
  const remember = (choice: Locale) => {
    if (hasStoredSession()) return;
    saveDeviceLocale(choice);
    applyLocale(choice).catch((error: unknown) => console.error('Error loading language:', error));
  };

  return (
    <nav aria-label={t('nav.language')} className="flex items-center rounded-full bg-slate-100 p-0.5 text-xs font-medium">
      {SUPPORTED_LOCALES.map((option) => (
        <Link
          key={option}
          to={publicPath(page, option)}
          lang={option}
          hrefLang={option}
          title={LOCALE_NAMES[option]}
          aria-current={option === locale ? 'page' : undefined}
          onClick={() => remember(option)}
          className={cn('rounded-full px-2.5 py-1.5 transition-colors', option === locale ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900')}
        >
          {LOCALE_SHORT_NAMES[option]}
        </Link>
      ))}
    </nav>
  );
}
