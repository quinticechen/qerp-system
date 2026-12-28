import { CheckCircle2 } from 'lucide-react';
import { usePublicPage } from '@/hooks/usePublicPage';
import { useReveal } from '@/hooks/useReveal';
import { cn } from '@/lib/utils';
import { HomeSectionHeading } from './HomeSectionHeading';

const NOTES = [
  { key: 'sales', apart: 'lg:-translate-y-6 lg:-rotate-2' },
  { key: 'purchasing', apart: 'lg:translate-x-6 lg:rotate-1' },
  { key: 'warehouse', apart: 'lg:translate-y-6 lg:-rotate-1' },
] as const;
const FACTS = ['ordered', 'received', 'outstanding'] as const;

/** Three separate notes line up and join into one order. */
export function HomeProblemSection() {
  const { t } = usePublicPage();
  const { ref, revealed } = useReveal<HTMLDivElement>(0.45);

  return (
    <section className="bg-white py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <HomeSectionHeading eyebrow={t('problem.eyebrow')} title={t('problem.title')} description={t('problem.body')} />
        <div ref={ref} className="mt-16 grid items-center gap-6 lg:grid-cols-[1fr_7rem_1fr] lg:gap-0">
          <ul className="space-y-4">
            {NOTES.map((note) => (
              <li
                key={note.key}
                className={cn('rounded-xl bg-amber-50 p-5 ring-1 ring-amber-200/70 transition-transform duration-1000 ease-in-out', !revealed && note.apart)}
              >
                <p className="text-xs font-semibold text-amber-900/70">{t(`problem.notes.${note.key}.who`)}</p>
                <p className="mt-1 text-slate-800">{t(`problem.notes.${note.key}.text`)}</p>
              </li>
            ))}
          </ul>

          <svg viewBox="0 0 112 300" preserveAspectRatio="none" fill="none" className="hidden h-full w-full lg:block" aria-hidden="true">
            {[50, 150, 250].map((y) => (
              <path
                key={y}
                d={`M0 ${y} C 60 ${y}, 52 150, 112 150`}
                pathLength={1}
                strokeDasharray={1}
                strokeDashoffset={revealed ? 0 : 1}
                strokeWidth={2}
                className="stroke-indigo-400 transition-[stroke-dashoffset] delay-500 duration-1000 ease-in-out"
              />
            ))}
          </svg>

          <div
            className={cn(
              'rounded-2xl bg-white p-7 shadow-xl shadow-indigo-900/10 ring-2 ring-indigo-600 transition delay-1000 duration-700 ease-out',
              revealed ? 'scale-100 opacity-100' : 'scale-95 opacity-0',
            )}
          >
            <p className="text-sm font-semibold text-indigo-700">{t('problem.merged.title')}</p>
            <p className="mt-3 text-lg font-semibold text-slate-900">{t('sample.customer')}</p>
            <p className="text-slate-600">{t('sample.itemOne')}</p>
            <ul className="mt-5 space-y-3">
              {FACTS.map((fact) => (
                <li key={fact} className="flex items-center gap-2.5 text-slate-800">
                  <CheckCircle2 className={cn('h-5 w-5 shrink-0', fact === 'outstanding' ? 'text-amber-500' : 'text-emerald-600')} aria-hidden="true" />
                  {t(`problem.merged.${fact}`)}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
