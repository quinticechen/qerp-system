import { SEO } from '@/components/SEO';
import { PublicLocaleContext, usePublicPage } from '@/hooks/usePublicPage';
import type { Locale } from '@/i18n/locales';
import { HomeHeader } from './HomeHeader';
import { HomeHero } from './HomeHero';
import { HomeResultsSection } from './HomeResultsSection';
import { HomeProblemSection } from './HomeProblemSection';
import { HomeFlowSection } from './HomeFlowSection';
import { HomeQuerySection } from './HomeQuerySection';
import { HomeFeatureSection } from './HomeFeatureSection';
import { HomeFaqSection } from './HomeFaqSection';
import { HomeCallToAction } from './HomeCallToAction';
import { HomeFooter } from './HomeFooter';
import { homeJsonLd } from './homeContent';

function HomeSeo() {
  const { t, locale } = usePublicPage();
  return (
    <SEO
      publicPage="/"
      locale={locale}
      title={t('seo.home.title')}
      fullTitle={t('seo.home.title')}
      description={t('seo.home.description')}
      keywords={t('seo.home.keywords')}
      jsonLd={homeJsonLd(t, locale)}
    />
  );
}

/** Public Home page for signed-out visitors: `/` in Chinese, `/en` in English (docs/requirements/HOME_PAGE.md). */
export function HomePage({ locale }: { locale: Locale }) {
  return (
    <PublicLocaleContext.Provider value={locale}>
      <div className="min-h-screen bg-white text-left text-slate-900">
        <HomeSeo />
        <HomeHeader page="/" />
        <main id="main">
          <HomeHero />
          <HomeResultsSection />
          <HomeProblemSection />
          <HomeFlowSection />
          <HomeQuerySection />
          <HomeFeatureSection />
          <HomeFaqSection />
          <HomeCallToAction />
        </main>
        <HomeFooter />
      </div>
    </PublicLocaleContext.Provider>
  );
}
