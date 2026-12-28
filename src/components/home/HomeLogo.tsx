import { Link } from 'react-router-dom';
import { usePublicPage } from '@/hooks/usePublicPage';

/** QERP wordmark; links to the top of the Home page. */
export function HomeLogo() {
  const { t, path } = usePublicPage();
  return (
    <Link to={path('/')} className="flex shrink-0 items-center gap-2" aria-label={t('nav.home')}>
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-lg font-bold text-white shadow-md shadow-blue-500/30">
        Q
      </span>
      <span className="flex flex-col leading-tight">
        <span className="text-lg font-bold text-slate-900">QERP</span>
        <span className="text-[11px] text-slate-500">{t('nav.tagline')}</span>
      </span>
    </Link>
  );
}
