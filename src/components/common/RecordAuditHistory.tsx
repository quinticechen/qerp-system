import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Json } from '@/integrations/supabase/types';
import { REFERENCE_FIELDS, RecordAuditEntry, RecordCreation, useRecordAuditLogs } from '@/hooks/useRecordAuditLogs';
import {
  AUDIT_ACTION_LABELS,
  AUDIT_FIELD_LABELS,
  AUDIT_SNAPSHOT_HIDDEN_FIELDS,
  AUDIT_TABLE_LABELS,
  AUDIT_VALUE_LABELS,
  formatAuditValue,
} from '@/lib/auditLabels';
import { useFormat } from '@/hooks/useFormat';
import { ROLE_LABELS } from '@/lib/roles';
import { RecordIdButton } from './RecordIdButton';

interface RecordAuditHistoryProps {
  recordId: string | null | undefined;
  creation?: RecordCreation;
}

type Names = Record<string, string>;

const formatFieldValue = (table: string, field: string, value: Json | undefined, names: Names) => {
  const codes = AUDIT_VALUE_LABELS[`${table}.${field}`];
  if (codes && typeof value === 'string' && codes[value]) return codes[value];
  if (field === 'role' && typeof value === 'string' && value in ROLE_LABELS) return ROLE_LABELS[value as keyof typeof ROLE_LABELS];
  return field in REFERENCE_FIELDS && typeof value === 'string' && names[value] ? names[value] : formatAuditValue(value);
};

// What the row is about, e.g. the product of an order line or the roll number of a roll
const subjectOf = (entry: RecordAuditEntry, names: Names): string | null => {
  const row = entry.action === 'DELETE' ? entry.old_data : entry.new_data;
  if (!row) return null;
  if (typeof row.roll_number === 'string') return row.roll_number;
  for (const field of ['product_id', 'inventory_roll_id']) {
    const value = row[field];
    if (typeof value === 'string' && names[value]) return names[value];
  }
  for (const field of ['name', 'display_name', 'full_name']) {
    if (typeof row[field] === 'string') return row[field] as string;
  }
  return null;
};

const FieldList = ({ rows }: { rows: { label: string; value: string }[] }) =>
  rows.length === 0 ? null : (
    <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
      {rows.map((row) => (
        <React.Fragment key={row.label}>
          <dt className="text-gray-600">{row.label}</dt>
          <dd className="break-all text-gray-900">{row.value}</dd>
        </React.Fragment>
      ))}
    </dl>
  );

const entryFields = (entry: RecordAuditEntry, names: Names) => {
  if (entry.action === 'UPDATE') {
    return entry.changed_fields.map((field) => ({
      label: AUDIT_FIELD_LABELS[field] ?? field,
      value: `${formatFieldValue(entry.table_name, field, entry.old_data?.[field], names)} → ${formatFieldValue(entry.table_name, field, entry.new_data?.[field], names)}`,
    }));
  }

  // Added or removed rows: show the meaningful contents of the row
  const row = (entry.action === 'INSERT' ? entry.new_data : entry.old_data) ?? {};
  return Object.keys(AUDIT_FIELD_LABELS)
    .filter((field) => !AUDIT_SNAPSHOT_HIDDEN_FIELDS.has(field))
    .filter((field) => row[field] !== undefined && row[field] !== null && row[field] !== '')
    .map((field) => ({
      label: AUDIT_FIELD_LABELS[field],
      value: formatFieldValue(entry.table_name, field, row[field], names),
    }));
};

export const RecordAuditHistory = ({ recordId, creation }: RecordAuditHistoryProps) => {
  const { t } = useTranslation();
  const { formatDateTime } = useFormat();
  const { data, isLoading, error } = useRecordAuditLogs(recordId, creation);

  if (isLoading) return <div className="py-4 text-center text-gray-500">{t('loading')}</div>;
  if (error) return <div className="py-4 text-center text-red-600">{t('history.loadError')}</div>;
  if (!data || data.entries.length === 0) return <div className="py-4 text-center text-gray-500">{t('history.empty')}</div>;

  const names = data.referenceNames;

  return (
    <ul className="space-y-2">
      {data.entries.map((entry) => {
        const subject = subjectOf(entry, names);
        return (
          <li key={entry.id} className="group relative rounded-lg border border-gray-200 p-3">
            <RecordIdButton recordId={entry.record_id} />
            <div className="pr-8 font-medium text-gray-900">
              {`${AUDIT_ACTION_LABELS[entry.action] ?? entry.action}${AUDIT_TABLE_LABELS[entry.table_name] ?? entry.table_name}${subject ? `「${subject}」` : ''}`}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-gray-600">
              <span>{entry.editorName ?? t('history.system')}</span>
              <span>·</span>
              <time dateTime={entry.changed_at}>{formatDateTime(entry.changed_at)}</time>
            </div>
            <FieldList rows={entryFields(entry, names)} />
          </li>
        );
      })}
    </ul>
  );
};
