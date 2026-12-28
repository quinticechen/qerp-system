import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { usePublicPage } from '@/hooks/usePublicPage';
import { HomeSectionHeading } from './HomeSectionHeading';
import { FAQS } from './homeContent';

export function HomeFaqSection() {
  const { t } = usePublicPage();
  return (
    <section id="faq" className="scroll-mt-16 bg-white py-24">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <HomeSectionHeading eyebrow={t('faq.eyebrow')} title={t('faq.title')} />
        <Accordion type="single" collapsible className="mt-12">
          {FAQS.map((key) => (
            <AccordionItem key={key} value={key}>
              <AccordionTrigger className="text-left text-base font-medium text-slate-900">{t(`faq.items.${key}.question`)}</AccordionTrigger>
              <AccordionContent className="text-base leading-relaxed text-slate-600">{t(`faq.items.${key}.answer`)}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
