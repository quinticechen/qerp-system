import { CheckCircle2 } from 'lucide-react';
import { MantaRayIcon } from '@/components/query/MantaRayIcon';
import { usePublicPage } from '@/hooks/usePublicPage';
import { useReveal, useStages } from '@/hooks/useReveal';
import { cn } from '@/lib/utils';

// 0 nothing, 1 the request, 2 the card, 3 the user presses Confirm, 4 the order is created
const LAST_STAGE = 4;
const shown = (visible: boolean) => cn('transition duration-500 ease-out', visible ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0');

/** A Query conversation that plays once; nothing here is interactive. */
export function HomeQueryChatSample() {
  const { t } = usePublicPage();
  const { ref, revealed, still } = useReveal<HTMLDivElement>(0.4);
  const stage = useStages(LAST_STAGE, revealed, still, 1100);
  const fields = [
    [t('flow.visual.customer'), t('sample.customer')],
    [t('flow.visual.product'), t('sample.itemOne')],
    [t('flow.visual.quantity'), '500 kg'],
    [t('flow.visual.price'), t('flow.visual.priceValue')],
  ];

  return (
    <div ref={ref} role="img" aria-label={t('query.chat.label')} className="overflow-hidden rounded-3xl bg-white shadow-2xl shadow-indigo-900/15 ring-1 ring-slate-200">
      <div className="flex items-center gap-3 bg-gradient-to-r from-indigo-600 to-purple-600 px-5 py-4 text-white">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20">
          <MantaRayIcon size={24} />
        </span>
        <div>
          <p className="font-semibold text-white">Query</p>
          <p className="text-xs text-white/90">{t('query.chat.role')}</p>
        </div>
      </div>
      <div className="space-y-4 bg-slate-50 p-5 text-sm">
        <p className={cn('ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-indigo-600 px-4 py-2.5 text-white', shown(stage >= 1))}>{t('query.chat.request')}</p>
        <div className={cn('max-w-[92%] space-y-3 rounded-2xl rounded-bl-md bg-white p-4 shadow-sm ring-1 ring-slate-100', shown(stage >= 2))}>
          <p className="text-slate-700">{t('query.chat.reply')}</p>
          <div className="rounded-xl border border-slate-200 p-3.5">
            <div className="flex items-center justify-between">
              <p className="font-semibold text-slate-800">{t('query.chat.cardTitle')}</p>
              <span className={cn('rounded-full px-2 py-0.5 text-xs transition-colors duration-500', stage >= 4 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800')}>
                {t(stage >= 4 ? 'query.chat.done' : 'query.chat.pending')}
              </span>
            </div>
            <dl className="mt-3 space-y-1.5">
              {fields.map(([label, value]) => (
                <div key={label} className="flex gap-3">
                  <dt className="w-16 shrink-0 text-slate-500">{label}</dt>
                  <dd className="text-slate-800">{value}</dd>
                </div>
              ))}
            </dl>
            <div className={cn('mt-4 flex gap-2 transition-opacity duration-500', stage >= 4 && 'opacity-40')}>
              <span className={cn('rounded-md px-3 py-1.5 text-xs font-medium text-white transition duration-300', stage === 3 ? 'scale-95 bg-indigo-800 ring-4 ring-indigo-200' : 'bg-indigo-600')}>{t('query.chat.confirm')}</span>
              <span className="rounded-md border border-slate-200 px-3 py-1.5 text-xs text-slate-600">{t('query.chat.cancel')}</span>
            </div>
          </div>
        </div>
        <p className={cn('flex w-fit items-center gap-2 rounded-2xl rounded-bl-md bg-white px-4 py-2.5 text-slate-800 shadow-sm ring-1 ring-slate-100', shown(stage >= 4))}>
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          {t('query.chat.created', { number: 'B202612280002' })}
        </p>
      </div>
    </div>
  );
}
