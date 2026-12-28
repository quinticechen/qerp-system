import { Link } from 'react-router-dom';
import { CompanyDetails } from '@/components/legal/CompanyDetails';
import { LegalLinks } from '@/components/legal/LegalLinks';
import { COMPANY } from '@/lib/companyInfo';
import { usePublicPage } from '@/hooks/usePublicPage';
import { HomeLogo } from './HomeLogo';
import { HOME_SECTIONS } from './homeContent';

export function HomeFooter() {
  const { t, path, locale } = usePublicPage();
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
      </div>
      <div className="mx-auto flex max-w-6xl flex-col gap-6 border-t border-slate-200 px-4 py-8 sm:px-6 md:flex-row md:items-end md:justify-between">
        <CompanyDetails locale={locale} />
        <div className="space-y-3 md:text-right">
          <LegalLinks locale={locale} className="md:justify-end" />
          <p className="text-sm text-slate-600">© {new Date().getFullYear()} {COMPANY.legalName}</p>
        </div>
      </div>
    </footer>
  );
}
