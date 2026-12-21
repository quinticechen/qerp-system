import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { OrganizationInfo } from '@/lib/organizationInfoForm';
import { organizationInfoChanges, toOrganizationInfoForm, validateOrganizationInfo } from '@/lib/organizationInfoForm';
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
};

const state = vi.hoisted(() => ({
  mutateAsync: vi.fn(),
}));
vi.mock('@/hooks/useOrganizationInfo', () => ({
  useOrganizationInfo: () => ({ data: INFO, isLoading: false, error: null }),
  useUpdateOrganizationInfo: () => ({ mutateAsync: state.mutateAsync, isPending: false }),
}));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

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

describe('OrganizationInfoCard', () => {
  beforeEach(() => {
    state.mutateAsync.mockReset();
  });

  it('shows every field in view mode, with「-」for empty ones', () => {
    render(<OrganizationInfoCard organizationId="org-1" canEdit />);
    expect(screen.getByText('永泰布行')).toBeTruthy();
    expect(screen.getByText('12345678')).toBeTruthy();
    expect(screen.getAllByText('-').length).toBe(2); // fax, bank account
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
    await waitFor(() => expect(state.mutateAsync).toHaveBeenCalledWith({ tax_id: '87654321', bank_account: '台灣銀行 123' }));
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
});
