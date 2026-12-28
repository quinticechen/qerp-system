import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Layout from './Layout';

vi.mock('@/integrations/supabase/client', () => ({ supabase: { auth: { signOut: vi.fn() } } }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: { email: 'lo@example.com' } }) }));
vi.mock('@/hooks/usePermissions', () => ({ usePermissions: () => ({ hasPermission: () => true, loading: false }) }));
vi.mock('@/components/auth/ProfileSettingsDialog', () => ({ default: () => null }));
vi.mock('@/components/organization/CreateOrganizationDialog', () => ({ CreateOrganizationDialog: () => null }));
vi.mock('@/components/organization/OrganizationLogo', () => ({ OrganizationLogo: () => null }));
vi.mock('@/components/RoutePermissionGuard', () => ({
  RoutePermissionGuard: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('@/components/billing/OrganizationActivationGate', () => ({
  OrganizationActivationGate: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('@/contexts/OrganizationContext', () => ({
  useOrganizationContext: () => ({
    organizations: [],
    currentOrganization: { id: 'org-1', name: 'lo1', logo_path: null },
    loading: false,
    switchOrganization: vi.fn(),
  }),
}));

const renderLayout = () =>
  render(<MemoryRouter initialEntries={['/permission']}><Layout><p>page</p></Layout></MemoryRouter>);

describe('AppSidebar', () => {
  beforeEach(() => {
    window.matchMedia = vi.fn().mockReturnValue({ addEventListener: vi.fn(), removeEventListener: vi.fn() });
    document.cookie = 'sidebar:state=; path=/; max-age=0';
  });

  it('holds the organization switcher, the pages and the account menu', () => {
    renderLayout();
    expect(screen.getByRole('button', { name: '切換組織：lo1' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '使用者選單' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '權限管理' }).getAttribute('aria-current')).toBe('page');
  });

  it('collapses and stays collapsed after a reload', () => {
    const { unmount } = renderLayout();
    fireEvent.click(screen.getByRole('button', { name: '收合選單' }));
    expect(screen.getByRole('button', { name: '展開選單' })).toBeTruthy();
    unmount();
    renderLayout();
    expect(screen.getByRole('button', { name: '展開選單' })).toBeTruthy();
  });
});
