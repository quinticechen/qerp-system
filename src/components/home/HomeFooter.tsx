import { Link } from 'react-router-dom';
import { usePublicPage } from '@/hooks/usePublicPage';
import { HomeLogo } from './HomeLogo';
import { HOME_SECTIONS } from './homeContent';

export function HomeFooter() {
  const { t, path } = usePublicPage();
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
        <HomeLogo />
        <nav aria-label={t('nav.footer')} className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
          {HOME_SECTIONS.map((section) => (
            <a key={section} href={`${path('/')}#${section}`} className="hover:text-indigo-600">{t(`nav.${section}`)}</a>
          ))}
          <Link to={path('/pricing')} className="hover:text-indigo-600">{t('nav.pricing')}</Link>
          <Link to="/login" className="hover:text-indigo-600">{t('nav.login')}</Link>
        </nav>
        <p className="text-sm text-slate-500">© {new Date().getFullYear()} QERP</p>
      </div>
    </footer>
  );
}
