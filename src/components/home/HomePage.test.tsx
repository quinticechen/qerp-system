import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { readDeviceLocale } from '@/i18n/deviceLocale';
import { HomePage } from './HomePage';
import { ORDER_TIME_SAVED_PERCENT } from './homeContent';

// docs/requirements/HOME_PAGE.md

vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: vi.fn() } }));

const renderHome = (path: string) =>
  render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/" element={<HomePage key="zh-TW" locale="zh-TW" />} />
          <Route path="/en" element={<HomePage key="en" locale="en" />} />
        </Routes>
      </MemoryRouter>
    </HelmetProvider>,
  );

const headLink = (selector: string) => document.head.querySelector(selector)?.getAttribute('href');

describe('HomePage', () => {
  it('is in Chinese at / and links to the Chinese pricing page', () => {
    renderHome('/');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('從接單到出貨');
    const trialLinks = screen.getAllByRole('link', { name: '免費試用' });
    expect(new Set(trialLinks.map((link) => link.getAttribute('href')))).toEqual(new Set(['/pricing']));
  });

  it('is entirely in English at /en, whatever the interface language', () => {
    renderHome('/en');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/From order to shipment,\s*in one system/);
    expect(document.body.textContent?.replace('中文', '')).not.toMatch(/[\u4e00-\u9fff]/);
    const trialLinks = screen.getAllByRole('link', { name: 'Start free trial' });
    expect(new Set(trialLinks.map((link) => link.getAttribute('href')))).toEqual(new Set(['/en/pricing']));
  });

  it('shows the result without waiting for an animation when nothing can be observed', () => {
    renderHome('/en');
    expect(ORDER_TIME_SAVED_PERCENT).toBe(90);
    expect(screen.getAllByText(/90%/).length).toBeGreaterThan(0);
    expect(screen.getByText('5–6 hours')).toBeTruthy();
  });

  it('the language switch opens the other address and the sign-in page follows the choice', () => {
    renderHome('/');
    fireEvent.click(screen.getByRole('link', { name: 'EN' }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('From order to shipment');
    expect(readDeviceLocale()).toBe('en');
    fireEvent.click(screen.getByRole('link', { name: '中文' }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('從接單到出貨');
    expect(readDeviceLocale()).toBe('zh-TW');
  });

  it('tells search engines about both languages', async () => {
    renderHome('/en');
    await waitFor(() => expect(headLink('link[rel="canonical"]')).toBe('https://qerp.qwizai.com/en'));
    expect(headLink('link[hreflang="zh-TW"]')).toBe('https://qerp.qwizai.com/');
    expect(headLink('link[hreflang="en"]')).toBe('https://qerp.qwizai.com/en');
    expect(headLink('link[hreflang="x-default"]')).toBe('https://qerp.qwizai.com/');
    expect(document.documentElement.lang).toBe('en');
  });
});
