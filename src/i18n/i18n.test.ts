import { afterEach, describe, expect, it } from 'vitest';
import { formatDate, formatDateTime, formatNumber } from '@/lib/format';
import i18n, { applyLocale } from '.';
import { resolveLocale, type LocaleSources } from './locales';
import en from './resources/en';
import zhTW from './resources/zh-TW';

// docs/requirements/MULTI_LANGUAGE.md

const sources = (overrides: Partial<LocaleSources>): LocaleSources => ({
  enabled: true,
  signedIn: true,
  preferredLocale: null,
  organizationLocale: null,
  deviceLocale: null,
  browserLanguages: [],
  ...overrides,
});

describe('resolveLocale', () => {
  it('prefers the user, then the organization', () => {
    expect(resolveLocale(sources({ preferredLocale: 'en', organizationLocale: 'zh-TW' }))).toBe('en');
    expect(resolveLocale(sources({ organizationLocale: 'en', deviceLocale: 'zh-TW' }))).toBe('en');
  });

  it('ignores values QERP does not support', () => {
    expect(resolveLocale(sources({ preferredLocale: 'xx', organizationLocale: 'en' }))).toBe('en');
    expect(resolveLocale(sources({ preferredLocale: { a: 1 }, organizationLocale: 'xx' }))).toBe('zh-TW');
  });

  it('uses the device, then the browser, before sign-in', () => {
    const signedOut = { signedIn: false, preferredLocale: 'en' };
    expect(resolveLocale(sources({ ...signedOut, deviceLocale: 'zh-TW', browserLanguages: ['en-US'] }))).toBe('zh-TW');
    expect(resolveLocale(sources({ ...signedOut, browserLanguages: ['ja', 'en-GB', 'zh-TW'] }))).toBe('en');
    expect(resolveLocale(sources({ ...signedOut, browserLanguages: ['zh-CN'] }))).toBe('zh-TW');
    expect(resolveLocale(sources({ ...signedOut, browserLanguages: ['ja'] }))).toBe('zh-TW');
  });

  it('is always zh-TW while the languages are not released', () => {
    expect(resolveLocale(sources({ enabled: false, preferredLocale: 'en', deviceLocale: 'en', browserLanguages: ['en'] }))).toBe('zh-TW');
  });
});

// "auth.invitations.pending_other" → its text; plural forms differ per language, so their suffix is dropped
const flatten = (node: object, path = ''): Map<string, string> => {
  const texts = new Map<string, string>();
  Object.entries(node).forEach(([key, value]) => {
    const next = path ? `${path}.${key}` : key;
    if (typeof value === 'string') texts.set(next.replace(/_(zero|one|two|few|many|other)$/, ''), value);
    else flatten(value, next).forEach((text, child) => texts.set(child, text));
  });
  return texts;
};
const placeholders = (text: string) => [...text.matchAll(/\{\{\w+\}\}|<\/?\w+>/g)].map(([match]) => match).sort();

describe('translation files', () => {
  const source = flatten(zhTW);
  const english = flatten(en);

  it('have the same texts in every language', () => {
    expect([...english.keys()].sort()).toEqual([...source.keys()].sort());
  });

  it('have the same placeholders, and no empty text', () => {
    source.forEach((text, key) => {
      expect(placeholders(english.get(key) ?? ''), key).toEqual(placeholders(text));
      expect(english.get(key)?.trim(), key).toBeTruthy();
    });
  });

  it('leave no Chinese in English', () => {
    english.forEach((text, key) => expect(text, key).not.toMatch(/[\u4e00-\u9fff]/));
  });
});

describe('applyLocale', () => {
  afterEach(() => applyLocale('zh-TW'));

  it('lets the last of several quick changes win', async () => {
    await Promise.all([applyLocale('en'), applyLocale('zh-TW')]);
    expect(i18n.language).toBe('zh-TW');
    await Promise.all([applyLocale('zh-TW'), applyLocale('en')]);
    expect(i18n.language).toBe('en');
  });

  it('shows Chinese for a text the language lacks', async () => {
    i18n.addResource('zh-TW', 'common', 'onlyInChinese', '只有中文');
    await applyLocale('en');
    expect(i18n.t('onlyInChinese' as 'loading')).toBe('只有中文');
  });
});

describe('format', () => {
  it('writes dates and numbers per language but keeps Taiwan time', () => {
    // 2026-12-27 16:30 UTC is already the 28th in Taiwan
    expect(formatDate('2026-12-27T16:30:00Z', 'zh-TW')).toBe('2026/12/28');
    expect(formatDate('2026-12-27T16:30:00Z', 'en')).toBe('12/28/2026');
    expect(formatDateTime('2026-12-27T16:30:00Z', 'en')).toContain('12:30:00');
    expect(formatNumber(12345.5, 'en')).toBe('12,345.5');
  });

  it('keeps the day of a date without a time', () => {
    expect(formatDate('2026-10-05', 'zh-TW')).toBe('2026/10/5');
  });
});
