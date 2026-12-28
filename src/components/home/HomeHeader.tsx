import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { usePublicPage } from '@/hooks/usePublicPage';
import type { PublicPath } from '@/lib/publicPages';
import { SkipLink } from '@/components/common/SkipLink';
import { HomeLogo } from './HomeLogo';
import { LanguageSwitch } from './LanguageSwitch';
import { HOME_SECTIONS } from './homeContent';

/** Header of the public pages (Home, Pricing, legal). */
export function HomeHeader({ page }: { page: PublicPath }) {
  const { t, path } = usePublicPage();
  return (
    <>
    <SkipLink label={t('nav.skip')} />
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <HomeLogo />
        <nav aria-label={t('nav.sections')} className="hidden items-center gap-6 lg:flex">
          {HOME_SECTIONS.map((section) => (
            <a key={section} href={`${path('/')}#${section}`} className="text-sm text-slate-600 transition-colors hover:text-indigo-600">
              {t(`nav.${section}`)}
            </a>
          ))}
          <Link to={path('/pricing')} className="text-sm text-slate-600 transition-colors hover:text-indigo-600">{t('nav.pricing')}</Link>
        </nav>
        <div className="flex items-center gap-1 sm:gap-2">
          <LanguageSwitch page={page} />
          <Button asChild variant="ghost" size="sm" className="px-2 sm:px-3">
            <Link to="/login">{t('nav.login')}</Link>
          </Button>
          <Button asChild size="sm" className="hidden bg-indigo-600 text-white hover:bg-indigo-700 sm:inline-flex">
            <Link to={path('/pricing')}>{t('trialButton')}</Link>
          </Button>
        </div>
      </div>
    </header>
    </>
  );
}
