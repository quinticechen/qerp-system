import { beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useUpdateOrganizationInfo } from './useOrganizationInfo';

// docs/requirements/ORGANIZATION_INFO.md §5: upload first, save the path, clean up the file nobody uses

const api = vi.hoisted(() => ({
  updateOrganizationInfo: vi.fn(),
  uploadOrganizationLogo: vi.fn(),
  deleteOrganizationLogo: vi.fn(),
  refreshOrganizations: vi.fn(),
}));
vi.mock('@/lib/api/organization', () => ({
  updateOrganizationInfo: api.updateOrganizationInfo,
  uploadOrganizationLogo: api.uploadOrganizationLogo,
  deleteOrganizationLogo: api.deleteOrganizationLogo,
}));
vi.mock('@/contexts/OrganizationContext', () => ({
  useOrganizationContext: () => ({ refreshOrganizations: api.refreshOrganizations }),
}));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: vi.fn() } }));

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>{children}</QueryClientProvider>
);
const file = new File(['x'], 'logo.png', { type: 'image/png' });

describe('useUpdateOrganizationInfo', () => {
  beforeEach(() => {
    Object.values(api).forEach((fn) => fn.mockReset());
    api.uploadOrganizationLogo.mockResolvedValue('org-1/logo-2.png');
    api.updateOrganizationInfo.mockResolvedValue({});
  });

  it('uploads, saves the new path, deletes the old file and refreshes the header', async () => {
    const { result } = renderHook(() => useUpdateOrganizationInfo('org-1'), { wrapper });
    await result.current.mutateAsync({ changes: {}, logo: { kind: 'replace', file }, previousLogoPath: 'org-1/logo-1.png' });
    expect(api.uploadOrganizationLogo).toHaveBeenCalledWith('org-1', file);
    expect(api.updateOrganizationInfo).toHaveBeenCalledWith('org-1', { logo_path: 'org-1/logo-2.png' });
    expect(api.deleteOrganizationLogo).toHaveBeenCalledWith('org-1/logo-1.png');
    expect(api.deleteOrganizationLogo).toHaveBeenCalledTimes(1);
    expect(api.refreshOrganizations).toHaveBeenCalledWith({ silent: true });
  });

  it('deletes the new upload when saving fails, and keeps the old logo', async () => {
    api.updateOrganizationInfo.mockRejectedValue(new Error('您的角色沒有權限執行此操作'));
    const { result } = renderHook(() => useUpdateOrganizationInfo('org-1'), { wrapper });
    await expect(
      result.current.mutateAsync({ changes: {}, logo: { kind: 'replace', file }, previousLogoPath: 'org-1/logo-1.png' }),
    ).rejects.toThrow('您的角色沒有權限執行此操作');
    expect(api.deleteOrganizationLogo).toHaveBeenCalledWith('org-1/logo-2.png');
    expect(api.deleteOrganizationLogo).not.toHaveBeenCalledWith('org-1/logo-1.png');
  });

  it('removing clears the path and deletes the file; text-only edits leave the logo alone', async () => {
    const { result } = renderHook(() => useUpdateOrganizationInfo('org-1'), { wrapper });
    await result.current.mutateAsync({ changes: {}, logo: { kind: 'remove' }, previousLogoPath: 'org-1/logo-1.png' });
    expect(api.updateOrganizationInfo).toHaveBeenLastCalledWith('org-1', { logo_path: '' });
    expect(api.deleteOrganizationLogo).toHaveBeenCalledWith('org-1/logo-1.png');

    api.deleteOrganizationLogo.mockReset();
    api.refreshOrganizations.mockReset();
    await result.current.mutateAsync({ changes: { phone: '02-1' }, logo: { kind: 'keep' }, previousLogoPath: 'org-1/logo-1.png' });
    expect(api.updateOrganizationInfo).toHaveBeenLastCalledWith('org-1', { phone: '02-1' });
    expect(api.uploadOrganizationLogo).not.toHaveBeenCalled();
    expect(api.deleteOrganizationLogo).not.toHaveBeenCalled();
    expect(api.refreshOrganizations).not.toHaveBeenCalled();
  });
});
