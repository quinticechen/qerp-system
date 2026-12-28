import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useLegalText } from '@/hooks/useLegalText';
import { cn } from '@/lib/utils';
import { publicPageLocale, publicPath } from '@/lib/publicPages';

const STORAGE_KEY = 'cookieNoticeSeen';
/** App pages shown without the sidebar. */
const STANDALONE_PAGE = /^\/(login|reset-password|create-organization|accept-invitation|checkout|billing)/;

const wasSeen = (): boolean => {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
};

/**
 * Tells first-time visitors what is stored on their device. QERP stores only what it needs, so there is
 * nothing to accept or refuse; anything optional (analytics, ads) must first turn this into a real choice.
 */
export function CookieNotice() {
  const [seen, setSeen] = useState(wasSeen);
  const { pathname } = useLocation();
  const pageLocale = publicPageLocale(pathname);
  const { t, locale } = useLegalText(pageLocale ?? undefined);
  if (seen) return null;

  const dismiss = () => {
    setSeen(true);
    try {
      localStorage.setItem(STORAGE_KEY, 'true');
    } catch {
      // Storage can be blocked; the notice then shows again on the next visit
    }
  };

  return (
    <section aria-label={t('cookieNotice.label')} className={cn(
      'fixed inset-x-4 bottom-4 z-40 rounded-xl bg-white p-4 text-left shadow-xl ring-1 ring-slate-300 sm:right-auto sm:max-w-sm',
      // Signed in: above the Query button on phones, beside the sidebar's user menu on wider screens
      !pageLocale && 'bottom-24 sm:bottom-4',
      !pageLocale && !STANDALONE_PAGE.test(pathname) && 'md:left-72 md:max-w-xs',
    )}>
      <p className="text-sm leading-relaxed text-slate-700">{t('cookieNotice.body')}</p>
      <div className="mt-3 flex items-center gap-4">
        <Button size="sm" onClick={dismiss}>{t('cookieNotice.ok')}</Button>
        <Link to={publicPath('/cookies', locale)} className="text-sm text-slate-700 underline underline-offset-2 hover:text-indigo-600">{t('cookieNotice.more')}</Link>
      </div>
    </section>
  );
}
