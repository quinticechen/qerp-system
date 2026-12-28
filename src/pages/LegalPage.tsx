import { SEO } from '@/components/SEO';
import { HomeFooter } from '@/components/home/HomeFooter';
import { HomeHeader } from '@/components/home/HomeHeader';
import { CompanyDetails } from '@/components/legal/CompanyDetails';
import { PublicLocaleContext, usePublicPage } from '@/hooks/usePublicPage';
import { useLegalText } from '@/hooks/useLegalText';
import { DEFAULT_LOCALE, type Locale } from '@/i18n/locales';
import { COMPANY, LEGAL_UPDATED } from '@/lib/companyInfo';
import type { LegalDocument } from '@/lib/publicPages';

interface LegalSection {
  title: string;
  body: string[];
}

function LegalContent({ document }: { document: LegalDocument }) {
  const { t: page, locale } = usePublicPage();
  const { t } = useLegalText(locale);
  const sections = Object.entries(t(`documents.${document}.sections`, { returnObjects: true }) as unknown as Record<string, LegalSection>);

  return (
    <div className="min-h-screen bg-white text-left text-slate-900">
      <SEO publicPage={`/${document}`} locale={locale} title={page(`seo.${document}.title`)} fullTitle={page(`seo.${document}.title`)} description={page(`seo.${document}.description`)} />
      <HomeHeader page={`/${document}`} />
      <main id="main" className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">{t(`documents.${document}.title`)}</h1>
        <p className="mt-3 text-sm text-slate-600">{t('updated', { date: LEGAL_UPDATED })}</p>
        <p className="mt-6 leading-relaxed text-slate-700">{t(`documents.${document}.intro`, { company: COMPANY.legalName })}</p>
        {sections.map(([key, section]) => (
          <section key={key} className="mt-10">
            <h2 className="text-xl font-semibold text-slate-900">{section.title}</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-slate-700">
              {section.body.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </section>
        ))}
        <section className="mt-12 rounded-xl bg-slate-50 p-6">
          <h2 className="mb-3 text-lg font-semibold text-slate-900">{t('company.title')}</h2>
          <CompanyDetails locale={locale} />
        </section>
      </main>
      <HomeFooter />
    </div>
  );
}

/** Privacy policy, terms, refund and cookie policies: `/privacy` in Chinese, `/en/privacy` in English. */
const LegalPage = ({ document, locale = DEFAULT_LOCALE }: { document: LegalDocument; locale?: Locale }) => (
  <PublicLocaleContext.Provider value={locale}>
    <LegalContent document={document} />
  </PublicLocaleContext.Provider>
);

export default LegalPage;
