import i18n from '@/i18n';

// Status wording shown on pages, in record dialogs and in the edit history. The labels follow the Interface
// Locale, so read them while rendering instead of keeping them in a constant.

const STATUSES = {
  order: ['pending', 'confirmed', 'factory_ordered', 'completed', 'cancelled'],
  payment: ['unpaid', 'partial_paid', 'paid'],
  orderShipping: ['not_started', 'partial_shipped', 'shipped'],
  purchase: ['pending', 'confirmed', 'partial_arrived', 'partial_received', 'completed', 'cancelled'],
  shipping: ['shipped', 'cancelled'],
} as const;

export type StatusKind = keyof typeof STATUSES;

export const statusLabels = (kind: StatusKind): Record<string, string> =>
  Object.fromEntries(STATUSES[kind].map((value) => [value, i18n.t(`terms:statuses.${kind}.${value}` as 'terms:statuses.order.pending')]));

/** For filters and selects, in workflow order. */
export const statusOptions = (kind: StatusKind): { value: string; label: string }[] =>
  Object.entries(statusLabels(kind)).map(([value, label]) => ({ value, label }));

export const statusLabel = (kind: StatusKind, value: string | null | undefined): string =>
  value ? statusLabels(kind)[value] ?? value : '-';
