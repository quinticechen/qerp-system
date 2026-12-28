import i18n from '@/i18n';
import { LOCALE_NAMES } from '@/i18n/locales';
import { qualityOptions } from './fabricQuality';
import { statusLabels } from './statusLabels';

// Display labels for record_audit_logs entries. They follow the Interface Locale, so read them while
// rendering. A table, field or action without a text is shown by its database name.

const auditText = (key: string, fallback: string, values?: Record<string, string>): string =>
  i18n.t(`audit:${key}` as 'audit:yes', { defaultValue: fallback, ...values });

/** e.g. 修改訂單產品「棉布 - 白」 */
export const auditTitle = (action: string, table: string, subject: string | null): string => {
  const record = auditText(`tables.${table}`, table);
  const title = auditText(`titles.${action}`, `${action} ${record}`, { record });
  return subject ? i18n.t('audit:subject', { title, subject }) : title;
};

export const auditFieldLabel = (field: string): string => auditText(`fields.${field}`, field);

// The order in which the contents of an added or removed row are listed
export const AUDIT_FIELDS = [
  'quantity',
  'unit_price',
  'specifications',
  'total_rolls',
  'shipped_quantity',
  'ordered_quantity',
  'ordered_rolls',
  'received_quantity',
  'current_quantity',
  'quality',
  'shelf',
  'warehouse_id',
  'product_id',
  'factory_id',
  'customer_id',
  'inventory_roll_id',
  'roll_number',
  'is_allocated',
  'status',
  'payment_status',
  'shipping_status',
  'note',
  'arrival_date',
  'expected_arrival_date',
  'order_date',
  'shipping_date',
  'total_shipped_quantity',
  'total_shipped_rolls',
  'name',
  'description',
  'is_active',
  'settings',
  'category',
  'color',
  'color_code',
  'color_hex',
  'group_id',
  'stock_thresholds',
  'unit_of_measure',
  'contact_person',
  'phone',
  'landline_phone',
  'fax',
  'email',
  'address',
  'tax_id',
  'bank_account',
  'logo_path',
  'default_locale',
  'location',
  'full_name',
  'display_name',
  'role',
  'user_id',
  'created_by',
  'owner_id',
  'invited_by',
  'granted_by',
];

export const formatAuditValue = (value: unknown): string => {
  if (value === null || value === undefined || value === '') return i18n.t('audit:emptyValue');
  if (typeof value === 'boolean') return value ? i18n.t('audit:yes') : i18n.t('audit:no');
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
};

const rowStatuses = (kind: 'orderItem' | 'purchaseItem' | 'color'): Record<string, string> =>
  i18n.t(`audit:values.${kind}`, { returnObjects: true }) as Record<string, string>;

// Coded values by `table.field`, worded as on the pages
export const AUDIT_VALUE_LABELS: Record<string, () => Record<string, string>> = {
  'orders.status': () => statusLabels('order'),
  'orders.payment_status': () => statusLabels('payment'),
  'orders.shipping_status': () => statusLabels('orderShipping'),
  'order_products.status': () => rowStatuses('orderItem'),
  'purchase_orders.status': () => statusLabels('purchase'),
  'purchase_order_items.status': () => rowStatuses('purchaseItem'),
  'shippings.status': () => statusLabels('shipping'),
  'products_new.status': () => rowStatuses('color'),
  'inventory_rolls.quality': () => Object.fromEntries(qualityOptions().map(({ value, label }) => [value, label])),
  'organizations.default_locale': () => LOCALE_NAMES,
};

// Bookkeeping columns left out when showing the contents of an added or removed row
export const AUDIT_SNAPSHOT_HIDDEN_FIELDS = new Set([
  'status',
  'shipped_quantity',
  'received_quantity',
  'current_quantity',
  'is_allocated',
]);
