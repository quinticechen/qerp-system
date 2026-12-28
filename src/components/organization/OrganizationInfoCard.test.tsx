import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { OrganizationInfo } from '@/lib/organizationInfoForm';
import { organizationInfoChanges, toOrganizationInfoForm, validateOrganizationInfo } from '@/lib/organizationInfoForm';
import { logoObjectPath, MAX_LOGO_BYTES, validateLogoFile } from '@/lib/organizationLogo';
import { OrganizationInfoCard } from './OrganizationInfoCard';

// docs/requirements/ORGANIZATION_INFO.md

const INFO: OrganizationInfo = {
  id: 'org-1',
  name: '永泰布行',
  address: '台北市中山區 1 號',
  phone: '02-1234-5678',
  fax: null,
  tax_id: '12345678',
  bank_account: null,
  logo_path: null,
  default_locale: 'zh-TW',
};

const state = vi.hoisted(() => ({
  mutateAsync: vi.fn(),
}));
vi.mock('@/hooks/useOrganizationInfo', () => ({
  useOrganizationInfo: () => ({ data: INFO, isLoading: false, error: null }),
  useUpdateOrganizationInfo: () => ({ mutateAsync: state.mutateAsync, isPending: false }),
}));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/lib/api/organization', () => ({
  organizationLogoUrl: (path: string) => `https://storage.test/${path}`,
}));
// jsdom has no object URLs
URL.createObjectURL = vi.fn(() => 'blob:preview');
URL.revokeObjectURL = vi.fn();

const logoFile = (type: string, size: number) => {
  const file = new File(['x'], type === 'image/png' ? 'logo.png' : 'logo.gif', { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
};

describe('organizationInfoForm', () => {
  it('requires a name and an 8-digit tax ID when one is given', () => {
    const form = toOrganizationInfoForm(INFO);
    expect(validateOrganizationInfo(form)).toEqual({});
    expect(validateOrganizationInfo({ ...form, name: '  ' }).name).toBe('請輸入組織名稱');
    expect(validateOrganizationInfo({ ...form, tax_id: '1234567' }).tax_id).toBe('統一編號須為 8 位數字');
    expect(validateOrganizationInfo({ ...form, tax_id: '' })).toEqual({});
  });

  it('sends only the changed fields, trimmed; clearing sends an empty string', () => {
    const form = { ...toOrganizationInfoForm(INFO), phone: '', fax: ' 02-9999 ', name: '永泰布行 ' };
    expect(organizationInfoChanges(INFO, form)).toEqual({ phone: '', fax: '02-9999' });
  });
});

describe('organizationLogo', () => {
  it('accepts PNG and JPG up to 2 MB', () => {
    expect(validateLogoFile({ type: 'image/png', size: MAX_LOGO_BYTES })).toBeNull();
    expect(validateLogoFile({ type: 'image/jpeg', size: 1000 })).toBeNull();
    expect(validateLogoFile({ type: 'image/gif', size: 1000 })).toBe('只能上傳 PNG 或 JPG 圖片');
    expect(validateLogoFile({ type: 'image/png', size: MAX_LOGO_BYTES + 1 })).toBe('圖片不可超過 2 MB');
  });

  it('names each upload uniquely inside the organization folder', () => {
    expect(logoObjectPath('org-1', { type: 'image/jpeg' }, 42)).toBe('org-1/logo-42.jpg');
    expect(logoObjectPath('org-1', { type: 'image/png' }, 43)).toBe('org-1/logo-43.png');
  });
});

describe('OrganizationInfoCard', () => {
  beforeEach(() => {
    state.mutateAsync.mockReset();
  });

  it('shows every field in view mode, with「-」for empty ones', () => {
    render(<OrganizationInfoCard organizationId="org-1" canEdit />);
    expect(screen.getByText('永泰布行')).toBeTruthy();
    expect(screen.getByText('12345678')).toBeTruthy();
    expect(screen.getAllByText('-').length).toBe(3); // logo, fax, bank account
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('hides 編輯 from members who may not edit', () => {
    render(<OrganizationInfoCard organizationId="org-1" canEdit={false} />);
    expect(screen.queryByRole('button', { name: '編輯' })).toBeNull();
  });

  it('edits, blocks an invalid tax ID, then saves only the changes', async () => {
    state.mutateAsync.mockResolvedValue({});
    render(<OrganizationInfoCard organizationId="org-1" canEdit />);
    fireEvent.click(screen.getByRole('button', { name: '編輯' }));

    fireEvent.change(screen.getByLabelText('統一編號'), { target: { value: '123' } });
    fireEvent.click(screen.getByRole('button', { name: '更新' }));
    expect(await screen.findByText('統一編號須為 8 位數字')).toBeTruthy();
    expect(state.mutateAsync).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('統一編號'), { target: { value: '87654321' } });
    fireEvent.change(screen.getByLabelText('銀行帳號'), { target: { value: '台灣銀行 123' } });
    fireEvent.click(screen.getByRole('button', { name: '更新' }));
    await waitFor(() => expect(state.mutateAsync).toHaveBeenCalledWith({
      changes: { tax_id: '87654321', bank_account: '台灣銀行 123' },
      logo: { kind: 'keep' },
      previousLogoPath: null,
    }));
    // Back to view mode after saving
    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull());
  });

  it('取消 discards the changes', () => {
    render(<OrganizationInfoCard organizationId="org-1" canEdit />);
    fireEvent.click(screen.getByRole('button', { name: '編輯' }));
    fireEvent.change(screen.getByLabelText('組織名稱 *'), { target: { value: '別的名字' } });
    fireEvent.click(screen.getByRole('button', { name: '取消' }));
    expect(screen.getByText('永泰布行')).toBeTruthy();
    expect(state.mutateAsync).not.toHaveBeenCalled();
  });

  it('shows the server message when saving fails and stays in edit mode', async () => {
    state.mutateAsync.mockRejectedValue(new Error('您的角色沒有權限執行此操作'));
    render(<OrganizationInfoCard organizationId="org-1" canEdit />);
    fireEvent.click(screen.getByRole('button', { name: '編輯' }));
    fireEvent.change(screen.getByLabelText('電話'), { target: { value: '02-0000-0000' } });
    fireEvent.click(screen.getByRole('button', { name: '更新' }));
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', '您的角色沒有權限執行此操作');
    expect(screen.getByLabelText('電話')).toBeTruthy();
  });

  it('refuses a GIF or a file over 2 MB, then saves a chosen PNG as the new logo', async () => {
    state.mutateAsync.mockResolvedValue({});
    render(<OrganizationInfoCard organizationId="org-1" canEdit />);
    fireEvent.click(screen.getByRole('button', { name: '編輯' }));
    const input = screen.getByLabelText('組織標誌');

    fireEvent.change(input, { target: { files: [logoFile('image/gif', 1000)] } });
    expect(screen.getByText('只能上傳 PNG 或 JPG 圖片')).toBeTruthy();
    fireEvent.change(input, { target: { files: [logoFile('image/png', 3 * 1024 * 1024)] } });
    expect(screen.getByText('圖片不可超過 2 MB')).toBeTruthy();

    const png = logoFile('image/png', 1000);
    fireEvent.change(input, { target: { files: [png] } });
    expect(screen.getByRole('img', { name: '永泰布行 標誌' }).getAttribute('src')).toBe('blob:preview');
    fireEvent.click(screen.getByRole('button', { name: '更新' }));
    await waitFor(() => expect(state.mutateAsync).toHaveBeenCalledWith({
      changes: {},
      logo: { kind: 'replace', file: png },
      previousLogoPath: null,
    }));
  });
});

describe('OrganizationInfoCard default language', () => {
  beforeEach(() => {
    state.mutateAsync.mockReset();
  });

  it('shows the Default Locale to members who may not edit', () => {
    render(<OrganizationInfoCard organizationId="org-1" canEdit={false} />);
    expect(screen.getByText('預設語言')).toBeTruthy();
    expect(screen.getByText('繁體中文')).toBeTruthy();
  });

  it('saves only the language when only the language changed', async () => {
    state.mutateAsync.mockResolvedValue({});
    render(<OrganizationInfoCard organizationId="org-1" canEdit />);
    fireEvent.click(screen.getByRole('button', { name: '編輯' }));
    fireEvent.keyDown(screen.getByRole('combobox', { name: '預設語言' }), { key: 'Enter' });
    fireEvent.keyDown(await screen.findByRole('option', { name: 'English' }), { key: 'Enter' });
    fireEvent.click(screen.getByRole('button', { name: '更新' }));
    await waitFor(() => expect(state.mutateAsync).toHaveBeenCalledWith({
      changes: { default_locale: 'en' },
      logo: { kind: 'keep' },
      previousLogoPath: null,
    }));
  });
});

describe('OrganizationInfoCard with a logo', () => {
  beforeEach(() => {
    state.mutateAsync.mockReset();
    INFO.logo_path = 'org-1/logo-1.png';
  });

  it('shows the saved logo and removes it on 移除標誌 + 更新', async () => {
    state.mutateAsync.mockResolvedValue({});
    render(<OrganizationInfoCard organizationId="org-1" canEdit />);
    expect(screen.getByRole('img', { name: '永泰布行 標誌' }).getAttribute('src')).toBe('https://storage.test/org-1/logo-1.png');
    fireEvent.click(screen.getByRole('button', { name: '編輯' }));
    fireEvent.click(screen.getByRole('button', { name: '移除標誌' }));
    expect(screen.queryByRole('img', { name: '永泰布行 標誌' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '更新' }));
    await waitFor(() => expect(state.mutateAsync).toHaveBeenCalledWith({
      changes: {},
      logo: { kind: 'remove' },
      previousLogoPath: 'org-1/logo-1.png',
    }));
  });
});
