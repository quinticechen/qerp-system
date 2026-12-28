import { usePublicPage } from '@/hooks/usePublicPage';
import { useReveal, useStages } from '@/hooks/useReveal';
import { cn } from '@/lib/utils';
import { FLOW_STEPS } from './homeContent';

const STATUSES = ['confirmed', 'ordered', 'received', 'shipped'] as const;
// Which stage fills each bar, and how far
const BARS = [
  { key: 'purchased', stage: 1, percent: 100, color: 'bg-indigo-500' },
  { key: 'received', stage: 2, percent: 80, color: 'bg-blue-500' },
  { key: 'shipped', stage: 3, percent: 40, color: 'bg-emerald-500' },
] as const;

/** A sample order that moves through purchasing, receiving and shipping once. */
export function HomeOrderSample() {
  const { t } = usePublicPage();
  const { ref, revealed, still } = useReveal<HTMLDivElement>();
  const stage = useStages(STATUSES.length - 1, revealed, still, 1300);

  return (
    <div ref={ref} role="img" aria-label={t('sample.label')} className="rounded-3xl bg-white p-6 shadow-2xl shadow-indigo-900/10 ring-1 ring-slate-200/70 sm:p-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">{t('sample.order', { number: 'B202612280001' })}</p>
          <p className="mt-1 text-lg font-semibold text-slate-900">{t('sample.customer')}</p>
        </div>
        <span
          key={stage}
          className={cn(
            'rounded-full px-3 py-1 text-xs font-semibold motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500',
            stage === 3 ? 'bg-emerald-100 text-emerald-800' : 'bg-indigo-50 text-indigo-700',
          )}
        >
          {t(`sample.status.${STATUSES[stage]}`)}
        </span>
      </div>

      {/* One thread through the four steps */}
      <div className="relative mt-7">
        <div className="absolute left-5 right-5 top-5 h-0.5 -translate-y-1/2 bg-slate-200" />
        <div className="absolute left-5 right-5 top-5 h-0.5 -translate-y-1/2">
          <div className="h-full origin-left bg-indigo-500 transition-transform duration-1000 ease-in-out" style={{ transform: `scaleX(${stage / 3})` }} />
        </div>
        <div className="relative flex justify-between">
          {FLOW_STEPS.map((step, index) => (
            <span
              key={step.key}
              className={cn(
                'flex h-10 w-10 items-center justify-center rounded-full border-2 transition-colors delay-500 duration-500',
                index <= stage ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 bg-white text-slate-400',
              )}
            >
              <step.icon className="h-4 w-4" />
            </span>
          ))}
        </div>
      </div>

      <div className="mt-7 divide-y divide-slate-100 border-y border-slate-100 text-sm">
        {(['One', 'Two'] as const).map((item) => (
          <div key={item} className="flex justify-between gap-4 py-3">
            <span className="text-slate-600">{t(`sample.item${item}`)}</span>
            <span className="whitespace-nowrap font-medium tabular-nums text-slate-900">{t(`sample.quantity${item}`)}</span>
          </div>
        ))}
      </div>

      <div className="mt-6 space-y-4">
        {BARS.map((bar) => (
          <div key={bar.key}>
            <div className="mb-1.5 flex justify-between text-sm">
              <span className="text-slate-600">{t(`sample.bar.${bar.key}`)}</span>
              <span className="font-medium tabular-nums text-slate-900">{stage >= bar.stage ? bar.percent : 0}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div className={cn('h-full rounded-full transition-[width] duration-1000 ease-out', bar.color)} style={{ width: `${stage >= bar.stage ? bar.percent : 0}%` }} />
            </div>
          </div>
        ))}
      </div>
      <p className="mt-6 text-xs text-slate-500">{t('sample.caption')}</p>
    </div>
  );
}
