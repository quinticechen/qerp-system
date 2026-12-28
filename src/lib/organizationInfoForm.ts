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

export const ORGANIZATION_INFO_FIELDS: OrganizationInfoFieldDef[] = [
  { key: 'name', label: '組織名稱', type: 'text', required: true, maxLength: 100, placeholder: '請輸入組織名稱' },
  { key: 'tax_id', label: '統一編號', type: 'text', inputMode: 'numeric', maxLength: 8, placeholder: '8 位數字' },
  { key: 'phone', label: '電話', type: 'tel', placeholder: '例：02-1234-5678' },
  { key: 'fax', label: '傳真', type: 'tel', placeholder: '例：02-1234-5679' },
  { key: 'address', label: '地址', type: 'text', wide: true, placeholder: '請輸入完整地址' },
  { key: 'bank_account', label: '銀行帳號', type: 'text', wide: true, placeholder: '例：台灣銀行 中山分行 123-456-789' },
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
  if (!form.name.trim()) errors.name = '請輸入組織名稱';
  const taxId = form.tax_id.trim();
  if (taxId && !TAX_ID_PATTERN.test(taxId)) errors.tax_id = '統一編號須為 8 位數字';
  return errors;
};

// Only the fields that differ from the saved values (trimmed), so the audit trail stays precise
export const organizationInfoChanges = (saved: OrganizationInfo, form: OrganizationInfoForm): ApiChanges => {
  const before = toOrganizationInfoForm(saved);
  const changes: ApiChanges = {};
  for (const { key } of ORGANIZATION_INFO_FIELDS) {
    const value = form[key].trim();
    if (value !== before[key].trim()) changes[key] = value;
  }
  return changes;
};
