import i18n from '@/i18n';
import type { PartnerKind } from '@/lib/api/partners';

// Customers and factories share their fields; this is the form both create and edit use

export interface PartnerRow {
  id: string;
  name: string;
  contact_person: string | null;
  phone: string | null;
  landline_phone: string | null;
  fax: string | null;
  email: string | null;
  address: string | null;
  note: string | null;
  is_active: boolean;
  created_at: string;
  updated_at?: string | null;
}

export type PartnerFieldKey = 'name' | 'contact_person' | 'phone' | 'landline_phone' | 'fax' | 'email' | 'address' | 'note';

export type PartnerForm = Record<PartnerFieldKey, string>;

export interface PartnerFieldDef {
  key: PartnerFieldKey;
  label: string;
  type: 'text' | 'email' | 'textarea';
  required?: boolean;
  placeholder?: string;
}

// Labels and messages follow the Interface Locale, so call these while rendering or submitting
export const partnerFieldDefs = (kind: PartnerKind): PartnerFieldDef[] => [
  { key: 'name', label: i18n.t(`partner:${kind}.name`), type: 'text', required: true },
  { key: 'contact_person', label: i18n.t('partner:contactPerson'), type: 'text', required: true },
  { key: 'phone', label: i18n.t('partner:phone'), type: 'text', placeholder: i18n.t('partner:phoneHint') },
  { key: 'landline_phone', label: i18n.t('partner:landlinePhone'), type: 'text', placeholder: i18n.t('partner:phoneHint') },
  { key: 'fax', label: i18n.t('partner:fax'), type: 'text' },
  { key: 'email', label: i18n.t('partner:email'), type: 'email' },
  { key: 'address', label: i18n.t('partner:address'), type: 'textarea' },
  { key: 'note', label: i18n.t('terms:note'), type: 'textarea' },
];

export const EMPTY_PARTNER_FORM: PartnerForm = {
  name: '',
  contact_person: '',
  phone: '',
  landline_phone: '',
  fax: '',
  email: '',
  address: '',
  note: '',
};

export const toPartnerForm = (row: PartnerRow): PartnerForm => ({
  name: row.name ?? '',
  contact_person: row.contact_person ?? '',
  phone: row.phone ?? '',
  landline_phone: row.landline_phone ?? '',
  fax: row.fax ?? '',
  email: row.email ?? '',
  address: row.address ?? '',
  note: row.note ?? '',
});

// The same rules the API checks, so mistakes show next to the field before saving
export const validatePartnerForm = (form: PartnerForm, kind: PartnerKind): Partial<Record<PartnerFieldKey, string>> => {
  const errors: Partial<Record<PartnerFieldKey, string>> = {};
  if (!form.name.trim()) errors.name = i18n.t(`partner:${kind}.missingName`);
  if (!form.contact_person.trim()) errors.contact_person = i18n.t('partner:missingContactPerson');
  if (!form.phone.trim() && !form.landline_phone.trim()) {
    errors.phone = i18n.t('partner:missingPhone');
    errors.landline_phone = i18n.t('partner:missingPhone');
  }
  return errors;
};
