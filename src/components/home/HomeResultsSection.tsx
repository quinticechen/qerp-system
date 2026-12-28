import { useEffect, useState } from 'react';
import { usePublicPage } from '@/hooks/usePublicPage';
import { useReveal } from '@/hooks/useReveal';
import { cn } from '@/lib/utils';
import { ORDER_MINUTES, ORDER_TIME_SAVED_PERCENT } from './homeContent';

const COUNT_MS = 1400;

/** Runs from 0 to `target` once `playing`; at the target from the start without motion. */
const useCountUp = (target: number, playing: boolean, still: boolean): number => {
  const [value, setValue] = useState(still ? target : 0);
  useEffect(() => {
    if (!playing || still) return;
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min((now - start) / COUNT_MS, 1);
      setValue(Math.round(target * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, playing, still]);
  return value;
};

export function HomeResultsSection() {
  const { t } = usePublicPage();
  const { ref, revealed, still } = useReveal<HTMLDivElement>();
  const percent = useCountUp(ORDER_TIME_SAVED_PERCENT, revealed, still);
  const bars = [
    { key: 'before', width: 100, bar: 'bg-slate-600', value: 'text-slate-300' },
    { key: 'after', width: (ORDER_MINUTES.after / ORDER_MINUTES.before) * 100, bar: 'bg-emerald-400', value: 'text-white' },
  ] as const;

  return (
    <section className="bg-slate-900 py-20 text-white">
      <div ref={ref} className="mx-auto max-w-6xl px-4 sm:px-6">
        <p className="text-sm font-semibold text-indigo-300">{t('results.eyebrow')}</p>
        <h2 className="mt-2 max-w-3xl text-balance text-3xl font-bold leading-tight text-white sm:text-4xl">{t('results.title')}</h2>

        <div className="mt-12 grid items-end gap-12 lg:grid-cols-[1fr_1.6fr]">
          <div>
            {/* Screen readers get the final number, not every step of the count */}
            <p className="text-7xl font-bold leading-none tracking-tight tabular-nums text-emerald-400 sm:text-8xl">
              <span aria-hidden="true">{t('results.savedValue', { percent })}</span>
              <span className="sr-only">{t('results.savedValue', { percent: ORDER_TIME_SAVED_PERCENT })}</span>
            </p>
            <p className="mt-4 text-slate-300">{t('results.saved')}</p>
          </div>
          <div>
            <p className="text-sm text-slate-400">{t('results.timeLabel')}</p>
            <dl className="mt-4 space-y-5">
              {bars.map((bar) => (
                <div key={bar.key}>
                  <div className="flex items-baseline justify-between">
                    <dt className="text-slate-300">{t(`results.${bar.key}`)}</dt>
                    <dd className={cn('text-2xl font-semibold tabular-nums', bar.value)}>{t(`results.${bar.key}Value`)}</dd>
                  </div>
                  <div className="mt-2 h-3 rounded-full bg-white/5" aria-hidden="true">
                    <div
                      className={cn('h-full rounded-full transition-[width] ease-out', bar.bar)}
                      style={{ width: revealed ? `${bar.width}%` : '0%', transitionDuration: bar.key === 'before' ? '1400ms' : '400ms' }}
                    />
                  </div>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <dl className="mt-14 grid gap-8 border-t border-white/10 pt-10 sm:grid-cols-2">
          {(['record', 'confirm'] as const).map((key) => (
            <div key={key} className="flex flex-col">
              <dt className="order-2 mt-2 max-w-sm leading-relaxed text-slate-300">{t(`results.${key}.body`)}</dt>
              <dd className="text-3xl font-bold">{t(`results.${key}.value`)}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-10 text-sm text-slate-400">{t('results.disclaimer')}</p>
      </div>
    </section>
  );
}
