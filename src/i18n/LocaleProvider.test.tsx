import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { HelmetProvider } from 'react-helmet-async';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js';
import ProfileSettingsDialog from '@/components/auth/ProfileSettingsDialog';
import { OrganizationProvider, useOrganizationContext } from '@/contexts/OrganizationContext';
import { applyLocale } from '.';
import { LocaleProvider } from './LocaleProvider';

// docs/requirements/MULTI_LANGUAGE.md: the real providers and settings dialog over a fake Supabase client

type Listener = (event: AuthChangeEvent, session: Session | null) => void;

const fake = vi.hoisted(() => ({
  session: null as unknown,
  listeners: new Set<unknown>(),
  memberships: [] as unknown[],
  organizationLoads: 0,
  updateUser: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => {
  const query = {
    select: () => query,
    eq: () => query,
    order: async () => {
      fake.organizationLoads += 1;
      return { data: fake.memberships, error: null };
    },
  };
  return {
    supabase: {
      from: () => query,
      auth: {
        getSession: async () => ({ data: { session: fake.session } }),
        onAuthStateChange: (listener: unknown) => {
          fake.listeners.add(listener);
          return { data: { subscription: { unsubscribe: () => fake.listeners.delete(listener) } } };
        },
        updateUser: fake.updateUser,
      },
    },
  };
});
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock('sonner', () => ({ toast }));

const signIn = (metadata: Record<string, unknown>) => {
  const user = { id: 'user-1', email: 'a@example.test', user_metadata: metadata, app_metadata: { provider: 'email' } } as unknown as User;
  fake.session = { user } as Session;
};
const membership = (id: string, default_locale: string) => ({
  id: `m-${id}`,
  user_id: 'user-1',
  organization_id: id,
  is_active: true,
  joined_at: '2026-01-01',
  organization: { id, name: id, default_locale },
});

const Page = () => {
  const { switchOrganization, loading } = useOrganizationContext();
  const [note, setNote] = useState('');
  if (loading) return <p>loading organizations</p>;
  return (
    <>
      <button onClick={() => switchOrganization('org-en')}>to en</button>
      <input aria-label="note" value={note} onChange={(e) => setNote(e.target.value)} />
      <ProfileSettingsDialog open onOpenChange={() => {}} />
    </>
  );
};
const renderApp = () =>
  render(
    <HelmetProvider>
      <OrganizationProvider>
        <LocaleProvider>
          <Page />
        </LocaleProvider>
      </OrganizationProvider>
    </HelmetProvider>,
  );
// The dialog hides the rest of the page from assistive technology
const hidden = { hidden: true };
const choose = async (current: string, option: string) => {
  fireEvent.keyDown(screen.getByRole('combobox', { name: current }), { key: 'Enter' });
  fireEvent.keyDown(await screen.findByRole('option', { name: option }), { key: 'Enter' });
};

describe('LocaleProvider', () => {
  beforeEach(() => {
    localStorage.clear();
    fake.listeners.clear();
    fake.organizationLoads = 0;
    fake.memberships = [membership('org-zh', 'zh-TW'), membership('org-en', 'en')];
    toast.error.mockReset();
    // Like Supabase: merge the metadata (null removes a key) and tell every listener
    fake.updateUser.mockReset().mockImplementation(async ({ data }: { data: Record<string, unknown> }) => {
      const { user } = fake.session as Session;
      const metadata = Object.fromEntries(Object.entries({ ...user.user_metadata, ...data }).filter(([, value]) => value !== null));
      signIn(metadata);
      fake.listeners.forEach((listener) => (listener as Listener)('USER_UPDATED', fake.session as Session));
      return { error: null };
    });
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });
  afterEach(async () => {
    vi.restoreAllMocks();
    await act(() => applyLocale('zh-TW'));
  });

  it('follows the current organization, also after switching', async () => {
    signIn({});
    renderApp();
    expect(await screen.findByRole('heading', { name: '個人設定' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'to en', ...hidden }));
    expect(await screen.findByRole('heading', { name: 'Personal settings' })).toBeInTheDocument();
    await waitFor(() => expect(document.documentElement.lang).toBe('en'));
    // Used for the sign-in page of the next visit
    await waitFor(() => expect(localStorage.getItem('interfaceLocale')).toBe('en'));
  });

  it('keeps the preference in every organization', async () => {
    signIn({ preferred_locale: 'zh-TW' });
    renderApp();
    await screen.findByRole('heading', { name: '個人設定' });
    fireEvent.click(screen.getByRole('button', { name: 'to en', ...hidden }));
    await act(async () => {});
    expect(screen.getByRole('heading', { name: '個人設定' })).toBeInTheDocument();
  });

  it('switches at once when the user chooses, keeps what is typed, and can follow the organization again', async () => {
    signIn({});
    renderApp();
    await screen.findByRole('heading', { name: '個人設定' });
    fireEvent.change(screen.getByLabelText('note'), { target: { value: 'draft' } });
    await choose('介面語言', 'English');

    expect(await screen.findByRole('heading', { name: 'Personal settings' })).toBeInTheDocument();
    expect(fake.updateUser).toHaveBeenLastCalledWith({ data: { preferred_locale: 'en' } });
    expect(screen.getByLabelText('note')).toHaveValue('draft');
    expect(fake.organizationLoads).toBe(1);

    await choose('Language', 'Organization default (繁體中文)');
    expect(await screen.findByRole('heading', { name: '個人設定' })).toBeInTheDocument();
    expect(fake.updateUser).toHaveBeenLastCalledWith({ data: { preferred_locale: null } });
  });

  it('stays in the current language and says so when saving fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    fake.updateUser.mockResolvedValue({ error: new Error('offline') });
    signIn({});
    renderApp();
    await screen.findByRole('heading', { name: '個人設定' });
    await choose('介面語言', 'English');
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('無法儲存語言設定，請稍後再試'));
    expect(screen.getByRole('heading', { name: '個人設定' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: '介面語言' })).toHaveTextContent('跟隨組織預設（繁體中文）');
  });
});
