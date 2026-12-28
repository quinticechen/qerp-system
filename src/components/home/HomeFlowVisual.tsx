import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { usePublicPage } from '@/hooks/usePublicPage';
import { cn } from '@/lib/utils';
import type { FlowStep } from './homeContent';

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex justify-between gap-4 py-3">
    <span className="text-slate-500">{label}</span>
    <span className="text-right font-medium tabular-nums text-slate-900">{children}</span>
  </div>
);

const ROLLS = [
  { number: '001', kg: '25.2 kg', grade: 'gradeA', shelf: 'A-01' },
  { number: '002', kg: '24.8 kg', grade: 'gradeA', shelf: 'A-01' },
  { number: '003', kg: '25.0 kg', grade: 'gradeB', shelf: 'A-02' },
] as const;

/** A simplified picture of the document each step works on, with sample data. */
export function HomeFlowVisual({ step }: { step: FlowStep }) {
  const { t } = usePublicPage();
  const frames: Record<FlowStep, { title: string; badge: string; body: ReactNode }> = {
    order: {
      title: t('sample.order', { number: 'B202612280001' }),
      badge: t('sample.status.confirmed'),
      body: (
        <>
          <Row label={t('flow.visual.customer')}>{t('sample.customer')}</Row>
          <Row label={t('flow.visual.product')}>{t('sample.itemOne')}</Row>
          <Row label={t('flow.visual.quantity')}>500 kg</Row>
          <Row label={t('flow.visual.price')}>{t('flow.visual.priceValue')}</Row>
        </>
      ),
    },
    purchase: {
      title: t('flow.visual.purchaseOrder', { number: 'P202612280001' }),
      badge: t('sample.status.ordered'),
      body: (
        <>
          <Row label={t('flow.visual.factory')}>{t('flow.visual.factoryName')}</Row>
          <Row label={t('flow.visual.product')}>{t('sample.itemOne')}</Row>
          <Row label={t('flow.visual.quantity')}>500 kg</Row>
          <Row label={t('flow.visual.toReceive')}><span className="text-amber-700">500 kg</span></Row>
        </>
      ),
    },
    receive: {
      title: t('flow.visual.receiving', { number: 'I202612280001' }),
      badge: t('sample.status.received'),
      body: ROLLS.map((roll) => (
        <div key={roll.number} className="grid grid-cols-[1.2fr_1fr_1fr_1fr] items-center gap-2 py-3.5 tabular-nums">
          <span className="font-medium text-slate-900">{t('flow.visual.roll', { number: roll.number })}</span>
          <span className="text-slate-700">{roll.kg}</span>
          <span className={cn(roll.grade === 'gradeA' ? 'text-emerald-700' : 'text-blue-700')}>{t(`flow.visual.${roll.grade}`)}</span>
          <span className="text-right text-slate-500">{t('flow.visual.shelf', { name: roll.shelf })}</span>
        </div>
      )),
    },
    ship: {
      title: t('flow.visual.shipment', { number: 'S202612280001' }),
      badge: t('sample.status.shipped'),
      body: (
        <>
          {ROLLS.slice(0, 2).map((roll) => (
            <div key={roll.number} className="flex items-center gap-3 py-3.5 tabular-nums">
              <span className="flex h-5 w-5 items-center justify-center rounded bg-indigo-600 text-white"><Check className="h-3.5 w-3.5" /></span>
              <span className="font-medium text-slate-900">{t('flow.visual.roll', { number: roll.number })}</span>
              <span className="ml-auto text-slate-700">{roll.kg}</span>
            </div>
          ))}
          <Row label={t('flow.visual.picked')}>50.0 kg</Row>
          <Row label={t('flow.visual.stockLeft')}>25.0 kg</Row>
        </>
      ),
    },
  };
  const frame = frames[step];

  return (
    <div className="w-full rounded-2xl bg-white p-6 shadow-xl shadow-indigo-900/10 ring-1 ring-slate-200/70">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <p className="font-semibold text-slate-900">{frame.title}</p>
        <span className="whitespace-nowrap rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">{frame.badge}</span>
      </div>
      <div className="divide-y divide-slate-100 text-sm">{frame.body}</div>
    </div>
  );
}
