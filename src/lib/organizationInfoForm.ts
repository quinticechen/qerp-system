import i18n from '@/i18n';
import type { ApiChanges } from '@/lib/api/client';

// Fields of the 組織資訊 card (docs/requirements/ORGANIZATION_INFO.md)

export interface OrganizationInfo {
  id: string;
  name: string;
  address: string | null;
  phone: string | null;
  fax: string | null;
  tax_id: string | null;
  bank_account: string | null;
  // Saved separately from the text fields (logo upload in the card)
  logo_path: string | null;
  // Default Locale, chosen from a list in the card
  default_locale: string;
}

export type OrganizationInfoKey = Exclude<keyof OrganizationInfo, 'id' | 'logo_path' | 'default_locale'>;
export type OrganizationInfoForm = Record<OrganizationInfoKey, string>;

export interface OrganizationInfoFieldDef {
  key: OrganizationInfoKey;
  label: string;
  type: 'text' | 'tel';
  required?: boolean;
  // Span both columns (long text)
  wide?: boolean;
  placeholder?: string;
  inputMode?: 'numeric';
  maxLength?: number;
}

// Labels and messages follow the Interface Locale, so call these while rendering or submitting
export const organizationInfoFields = (): OrganizationInfoFieldDef[] => [
  { key: 'name', label: i18n.t('organization:info.name'), type: 'text', required: true, maxLength: 100, placeholder: i18n.t('organization:info.missingName') },
  { key: 'tax_id', label: i18n.t('organization:info.taxId'), type: 'text', inputMode: 'numeric', maxLength: 8, placeholder: i18n.t('organization:info.taxIdPlaceholder') },
  { key: 'phone', label: i18n.t('organization:info.phone'), type: 'tel', placeholder: i18n.t('organization:info.phoneExample') },
  { key: 'fax', label: i18n.t('organization:info.fax'), type: 'tel', placeholder: i18n.t('organization:info.faxExample') },
  { key: 'address', label: i18n.t('organization:info.address'), type: 'text', wide: true, placeholder: i18n.t('organization:info.addressPlaceholder') },
  { key: 'bank_account', label: i18n.t('organization:info.bankAccount'), type: 'text', wide: true, placeholder: i18n.t('organization:info.bankAccountExample') },
];

export const TAX_ID_PATTERN = /^[0-9]{8}$/;

export const toOrganizationInfoForm = (info: OrganizationInfo): OrganizationInfoForm => ({
  name: info.name,
  address: info.address ?? '',
  phone: info.phone ?? '',
  fax: info.fax ?? '',
  tax_id: info.tax_id ?? '',
  bank_account: info.bank_account ?? '',
});

// Same rules as update_organization_info, so most mistakes are caught before saving
export const validateOrganizationInfo = (form: OrganizationInfoForm): Partial<Record<OrganizationInfoKey, string>> => {
  const errors: Partial<Record<OrganizationInfoKey, string>> = {};
  if (!form.name.trim()) errors.name = i18n.t('organization:info.missingName');
  const taxId = form.tax_id.trim();
  if (taxId && !TAX_ID_PATTERN.test(taxId)) errors.tax_id = i18n.t('organization:info.invalidTaxId');
  return errors;
};

// Only the fields that differ from the saved values (trimmed), so the audit trail stays precise
export const organizationInfoChanges = (saved: OrganizationInfo, form: OrganizationInfoForm): ApiChanges => {
  const before = toOrganizationInfoForm(saved);
  const changes: ApiChanges = {};
  for (const key of Object.keys(before) as OrganizationInfoKey[]) {
    const value = form[key].trim();
    if (value !== before[key].trim()) changes[key] = value;
  }
  return changes;
};
