import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { usePublicPage } from '@/hooks/usePublicPage';
import { HomeOrderSample } from './HomeOrderSample';
import { TrialButton } from './TrialButton';

export function HomeHero() {
  const { t } = usePublicPage();
  return (
    <section className="relative overflow-hidden bg-slate-50">
      <div className="absolute -right-24 -top-32 h-[28rem] w-[28rem] rounded-full bg-indigo-300/25 blur-3xl" aria-hidden="true" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-[1.1fr_1fr]">
        <div className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-700">
          <p className="text-sm font-semibold text-indigo-700">{t('hero.badge')}</p>
          <h1 className="mt-4 text-balance text-4xl font-bold leading-[1.15] tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
            <span className="block">{t('hero.titleStart')}</span>
            <span className="block text-indigo-600">{t('hero.titleEnd')}</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600">{t('hero.body')}</p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <TrialButton />
            <Button asChild size="lg" variant="outline" className="h-12 bg-white px-8 text-base">
              <Link to="/login">{t('hero.signIn')}</Link>
            </Button>
          </div>
        </div>
        <HomeOrderSample />
      </div>
    </section>
  );
}
