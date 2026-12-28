import { useEffect, useRef, useState } from 'react';
import { usePublicPage } from '@/hooks/usePublicPage';
import { cn } from '@/lib/utils';
import { HomeFlowVisual } from './HomeFlowVisual';
import { HomeSectionHeading } from './HomeSectionHeading';
import { FLOW_STEPS } from './homeContent';

/** Wide screens: the picture stays in place and follows the step being read. Narrow: each step has its own. */
export function HomeFlowSection() {
  const { t } = usePublicPage();
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || !listRef.current) return;
    const items = [...listRef.current.children];
    // Only the middle of the window counts, so exactly one step is active
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => entry.isIntersecting && setActive(items.indexOf(entry.target))),
      { rootMargin: '-50% 0px -50% 0px' },
    );
    items.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  return (
    <section id="flow" className="scroll-mt-16 bg-slate-50 py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <HomeSectionHeading eyebrow={t('flow.eyebrow')} title={t('flow.title')} />
        <div className="mt-14 lg:mt-0 lg:grid lg:grid-cols-2 lg:gap-16">
          <ol ref={listRef} className="space-y-12 lg:space-y-0">
            {FLOW_STEPS.map((step, index) => (
              <li key={step.key} className="lg:flex lg:min-h-[46vh] lg:items-center">
                <div className={cn('transition-opacity duration-500', index !== active && 'lg:opacity-40')}>
                  <div className="flex items-center gap-4">
                    <span className={cn('flex h-12 w-12 items-center justify-center rounded-full bg-indigo-600 text-white transition-colors duration-500', index !== active && 'lg:bg-slate-300')}>
                      <step.icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="text-2xl font-bold text-slate-900">{t(`flow.steps.${step.key}.title`)}</h3>
                  </div>
                  <p className="mt-4 max-w-md text-lg leading-relaxed text-slate-600">{t(`flow.steps.${step.key}.body`)}</p>
                  <div className="mt-6 lg:hidden" aria-hidden="true">
                    <HomeFlowVisual step={step.key} />
                  </div>
                </div>
              </li>
            ))}
          </ol>
          <div className="hidden lg:block" aria-hidden="true">
            <div className="sticky top-[27vh] flex min-h-[46vh] items-center">
              <div className="relative h-[22rem] w-full">
                {FLOW_STEPS.map((step, index) => (
                  <div
                    key={step.key}
                    className={cn(
                      'absolute inset-0 flex items-center transition duration-500 ease-out',
                      index === active ? 'translate-y-0 opacity-100' : index < active ? '-translate-y-8 opacity-0' : 'translate-y-8 opacity-0',
                    )}
                  >
                    <HomeFlowVisual step={step.key} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
