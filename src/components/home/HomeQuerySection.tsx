import { MessageSquareText, MousePointerClick, ShieldCheck } from 'lucide-react';
import { usePublicPage } from '@/hooks/usePublicPage';
import { HomeQueryChatSample } from './HomeQueryChatSample';
import { HomeSectionHeading } from './HomeSectionHeading';
import { TrialButton } from './TrialButton';

const POINTS = [
  { key: 'talk', icon: MessageSquareText },
  { key: 'confirm', icon: ShieldCheck },
  { key: 'open', icon: MousePointerClick },
] as const;
const EXAMPLES = ['lowStock', 'canShip', 'newOrder'] as const;

export function HomeQuerySection() {
  const { t } = usePublicPage();
  return (
    <section id="query" className="scroll-mt-16 bg-white py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <HomeSectionHeading eyebrow={t('query.eyebrow')} title={t('query.title')} description={t('query.body')} />
        <div className="mt-14 grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <HomeQueryChatSample />
          <div className="space-y-8">
            {POINTS.map((point) => (
              <div key={point.key} className="flex gap-4">
                <point.icon className="mt-1 h-6 w-6 shrink-0 text-indigo-600" aria-hidden="true" />
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">{t(`query.points.${point.key}.title`)}</h3>
                  <p className="mt-1 leading-relaxed text-slate-600">{t(`query.points.${point.key}.body`)}</p>
                </div>
              </div>
            ))}
            <div>
              <p className="text-sm font-medium text-slate-500">{t('query.tryLabel')}</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {EXAMPLES.map((example) => (
                  <li key={example} className="rounded-2xl bg-indigo-50 px-3.5 py-1.5 text-sm text-indigo-800">{t(`query.examples.${example}`)}</li>
                ))}
              </ul>
            </div>
            <TrialButton />
          </div>
        </div>
      </div>
    </section>
  );
}
