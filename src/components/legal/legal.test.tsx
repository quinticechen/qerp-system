import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DeleteOrganizationDialog } from '@/components/organization/DeleteOrganizationDialog';
import { BillingCard } from '@/components/billing/BillingCard';
import { SUPPORTED_LOCALES } from '@/i18n/locales';
import { LEGAL_DOCUMENTS, publicPageLocale, publicPath } from '@/lib/publicPages';
import { LEGAL_UPDATED } from '@/lib/companyInfo';
import CheckoutPage from '@/pages/CheckoutPage';
import LegalPage from '@/pages/LegalPage';
import Login from '@/pages/Login';
import { CookieNotice } from './CookieNotice';

// docs/requirements/LEGAL_COMPLIANCE.md

const mocks = vi.hoisted(() => ({ signUp: vi.fn(), signInWithOAuth: vi.fn(), rpc: vi.fn(), startCheckout: vi.fn(), cancelAtPeriodEnd: false }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn(),
    rpc: mocks.rpc,
    auth: { getSession: async () => ({ data: { session: null } }), signUp: mocks.signUp, signInWithOAuth: mocks.signInWithOAuth },
  },
}));
vi.mock('@/contexts/OrganizationContext', () => ({
  useOrganizationContext: () => ({ currentOrganization: { id: 'org-1', name: '永泰布行' }, hasNoOrganizations: false, loading: false, refreshOrganizations: vi.fn() }),
}));
vi.mock('@/hooks/useOrganizationPermissions', () => ({ useOrganizationPermissions: () => ({ hasPermission: () => true, loading: false }) }));
vi.mock('@/lib/billingApi', () => ({ startCheckout: mocks.startCheckout, openBillingPortal: vi.fn() }));

const renderAt = (path: string, element: JSX.Element) =>
  render(
    <HelmetProvider>
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <MemoryRouter initialEntries={[path]}><Routes><Route path="*" element={element} /></Routes></MemoryRouter>
      </QueryClientProvider>
    </HelmetProvider>,
  );

const REQUIRED = '請先勾選同意，才能繼續';

beforeEach(() => {
  localStorage.clear();
  mocks.signUp.mockReset().mockResolvedValue({ error: null });
  mocks.signInWithOAuth.mockReset().mockResolvedValue({ error: null });
  mocks.startCheckout.mockReset().mockReturnValue(new Promise(() => {}));
  mocks.cancelAtPeriodEnd = false;
  mocks.rpc.mockReset().mockImplementation(async () => ({
    data: { plan: 'standard', status: 'active', billing_period: 'month', current_period_end: '2027-01-20T00:00:00Z', cancel_at_period_end: mocks.cancelAtPeriodEnd, max_members: 10, members: 1, query_messages_per_month: 1000, query_messages_used: 0 },
    error: null,
  }));
});

describe('legal pages', () => {
  it.each(SUPPORTED_LOCALES.flatMap((locale) => LEGAL_DOCUMENTS.map((document) => ({ locale, document }))))(
    '$document in $locale names the company and links every document',
    ({ locale, document }) => {
      const path = publicPath(`/${document}`, locale);
      expect(publicPageLocale(path)).toBe(locale);
      renderAt(path, <LegalPage document={document} locale={locale} />);
      expect(screen.getAllByText('QWIZ AI LLC').length).toBeGreaterThan(0);
      expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(3);
      const links = screen.getAllByRole('link').map((link) => link.getAttribute('href'));
      LEGAL_DOCUMENTS.forEach((name) => expect(links).toContain(publicPath(`/${name}`, locale)));
      expect(window.document.body.textContent).not.toMatch(/\{\{|documents\./);
      if (locale === 'en') expect(window.document.body.textContent?.replace('中文', '')).not.toMatch(/[\u4e00-\u9fff]/);
    },
  );
});

describe('consent', () => {
  const openSignUp = () => {
    renderAt('/login', <Login />);
    fireEvent.mouseDown(screen.getByRole('tab', { name: '註冊' }), { button: 0 });
  };

  it('email sign-up needs the box ticked, and records which terms were accepted and when', async () => {
    openSignUp();
    const box = screen.getByRole('checkbox');
    expect(box.getAttribute('aria-checked')).toBe('false');
    fireEvent.change(screen.getByLabelText('姓名'), { target: { value: '王小明' } });
    fireEvent.change(screen.getByLabelText('電子郵件'), { target: { value: 'wang@example.com' } });
    fireEvent.change(screen.getByLabelText('密碼'), { target: { value: 'password-1' } });
    fireEvent.change(screen.getByLabelText('確認密碼'), { target: { value: 'password-1' } });
    fireEvent.click(screen.getByRole('button', { name: '建立帳戶' }));
    expect(screen.getByText(REQUIRED)).toBeTruthy();
    expect(mocks.signUp).not.toHaveBeenCalled();

    fireEvent.click(box);
    fireEvent.click(screen.getByRole('button', { name: '建立帳戶' }));
    await waitFor(() => expect(mocks.signUp).toHaveBeenCalledTimes(1));
    const { data } = mocks.signUp.mock.calls[0][0].options;
    expect(data.terms_version).toBe(LEGAL_UPDATED);
    expect(Number.isNaN(Date.parse(data.terms_accepted_at))).toBe(false);
  });

  it('Google sign-up needs it too', async () => {
    openSignUp();
    fireEvent.click(screen.getByRole('button', { name: '使用 Google 註冊' }));
    expect(screen.getByText(REQUIRED)).toBeTruthy();
    expect(mocks.signInWithOAuth).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: '使用 Google 註冊' }));
    await waitFor(() => expect(mocks.signInWithOAuth).toHaveBeenCalledTimes(1));
  });

  it('checkout shows the renewal and possible bank fee, and needs agreement before paying', () => {
    renderAt('/checkout?plan=standard&period=year', <CheckoutPage />);
    expect(screen.getByText(/今天付款 NT\$14,900，之後每年自動續訂/)).toBeTruthy();
    expect(screen.getByText(/海外交易手續費/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '前往付款' }));
    expect(screen.getByText(REQUIRED)).toBeTruthy();
    expect(mocks.startCheckout).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: '前往付款' }));
    expect(mocks.startCheckout).toHaveBeenCalledWith('org-1', 'standard', 'year');
  });
});

describe('subscriptions', () => {
  it('can be cancelled from the billing card until they are cancelled', async () => {
    renderAt('/system', <BillingCard organizationId="org-1" canEdit />);
    expect(await screen.findByRole('button', { name: '取消訂閱' })).toBeTruthy();
  });

  it('hides the cancel link once the subscription is ending', async () => {
    mocks.cancelAtPeriodEnd = true;
    renderAt('/system', <BillingCard organizationId="org-1" canEdit />);
    await screen.findByRole('button', { name: '管理方案與付款' });
    expect(screen.queryByRole('button', { name: '取消訂閱' })).toBeNull();
  });

  const confirmDeletion = () => {
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '永泰布行' } });
    fireEvent.click(screen.getByRole('checkbox'));
    return screen.getByRole('button', { name: '永久刪除組織' }) as HTMLButtonElement;
  };

  it('an organization that is still being charged cannot be deleted', async () => {
    renderAt('/system', <DeleteOrganizationDialog open onOpenChange={() => {}} />);
    expect((await screen.findByRole('alert')).textContent).toContain('請先在「方案與帳單」取消訂閱');
    expect(confirmDeletion().disabled).toBe(true);
  });

  it('can be deleted once the subscription is ending', async () => {
    mocks.cancelAtPeriodEnd = true;
    renderAt('/system', <DeleteOrganizationDialog open onOpenChange={() => {}} />);
    const button = confirmDeletion();
    await waitFor(() => expect(button.disabled).toBe(false));
  });
});

describe('CookieNotice', () => {
  it('follows the language of a public address and stays away once seen', () => {
    const { unmount } = renderAt('/en/pricing', <CookieNotice />);
    expect(screen.getByRole('link', { name: 'Cookie policy' }).getAttribute('href')).toBe('/en/cookies');
    fireEvent.click(screen.getByRole('button', { name: 'Got it' }));
    expect(screen.queryByRole('button')).toBeNull();
    unmount();
    renderAt('/', <CookieNotice />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});
