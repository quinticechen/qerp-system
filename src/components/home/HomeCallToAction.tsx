import { usePublicPage } from '@/hooks/usePublicPage';
import { TrialButton } from './TrialButton';

export function HomeCallToAction() {
  const { t } = usePublicPage();
  return (
    <section className="bg-indigo-700 py-20">
      <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
        <h2 className="text-balance text-3xl font-bold text-white sm:text-4xl">{t('closing.title')}</h2>
        <p className="mt-4 text-lg text-indigo-100">{t('closing.body')}</p>
        <TrialButton className="mt-8 bg-white font-semibold text-indigo-700 hover:bg-indigo-50" />
      </div>
    </section>
  );
}
