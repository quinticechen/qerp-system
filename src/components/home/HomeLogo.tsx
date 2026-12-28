import { Link } from 'react-router-dom';
import { BrandIcon } from '@/components/common/BrandIcon';
import { usePublicPage } from '@/hooks/usePublicPage';

/** QERP wordmark; links to the top of the Home page. */
export function HomeLogo() {
  const { t, path } = usePublicPage();
  return (
    <Link to={path('/')} className="flex shrink-0 items-center gap-2" aria-label={t('nav.home')}>
      <BrandIcon className="h-9 w-9 rounded-xl shadow-md shadow-blue-500/30" />
      <span className="flex flex-col leading-tight">
        <span className="text-lg font-bold text-slate-900">QERP</span>
        <span className="text-[11px] text-slate-500">{t('nav.tagline')}</span>
      </span>
    </Link>
  );
}
