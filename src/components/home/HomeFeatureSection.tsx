import { usePublicPage } from '@/hooks/usePublicPage';
import { HomeRolesSection } from './HomeRolesSection';
import { HomeSectionHeading } from './HomeSectionHeading';
import { Reveal } from './Reveal';
import { FEATURES } from './homeContent';

export function HomeFeatureSection() {
  const { t } = usePublicPage();
  return (
    <section id="features" className="scroll-mt-16 bg-slate-50 py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <HomeSectionHeading eyebrow={t('features.eyebrow')} title={t('features.title')} />
        <div className="mt-14 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, index) => (
            <Reveal key={feature.key} delay={(index % 3) * 100}>
              <feature.icon className="h-6 w-6 text-indigo-600" aria-hidden="true" />
              <h3 className="mt-4 text-lg font-semibold text-slate-900">{t(`features.items.${feature.key}.title`)}</h3>
              <p className="mt-2 leading-relaxed text-slate-600">{t(`features.items.${feature.key}.body`)}</p>
            </Reveal>
          ))}
        </div>
        <HomeRolesSection />
      </div>
    </section>
  );
}
