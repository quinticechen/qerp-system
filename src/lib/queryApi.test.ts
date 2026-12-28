import { afterEach, describe, expect, it, vi } from 'vitest';
import { applyLocale } from '@/i18n';
import { postQueryApi } from './queryApi';

const auth = vi.hoisted(() => ({ session: { access_token: 'jwt' } as { access_token: string } | null }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { auth: { getSession: async () => ({ data: { session: auth.session } }) } },
}));

const stubFetch = (response: Response) => {
  const fetchMock = vi.fn().mockResolvedValue(response);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};

describe('postQueryApi', () => {
  afterEach(async () => {
    vi.unstubAllGlobals();
    auth.session = { access_token: 'jwt' };
    await applyLocale('zh-TW');
  });

  it('sends the interface language, also when there is nothing else to send', async () => {
    await applyLocale('en');
    const fetchMock = stubFetch(new Response('{}'));
    await postQueryApi('/query/actions/a/confirm');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ locale: 'en' });
  });

  it("throws the server's message, or says that the server failed", async () => {
    stubFetch(new Response('{"error":"此操作已取消"}', { status: 409 }));
    await expect(postQueryApi('/query')).rejects.toThrow('此操作已取消');
    await applyLocale('en');
    stubFetch(new Response('', { status: 502 }));
    await expect(postQueryApi('/query')).rejects.toThrow('Server error (502)');
  });

  it('asks a signed-out user to reload', async () => {
    auth.session = null;
    await expect(postQueryApi('/query')).rejects.toThrow('未登入，請重新整理頁面');
  });
});
