import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { applyLocale } from '@/i18n';
import { apiErrorMessage } from '@/lib/api/client';
import { isKnownServerMessage, translateServerMessage } from './serverMessages';

describe('translateServerMessage', () => {
  beforeEach(() => applyLocale('en'));
  afterEach(() => applyLocale('zh-TW'));

  it('keeps the names and numbers of the message', () => {
    expect(translateServerMessage('布卷「R-001」庫存不足，最多可再出貨 12.5 公斤')).toBe(
      'Not enough stock on roll “R-001”; at most 12.5 kg more can be shipped',
    );
    expect(translateServerMessage('產品「棉布 - 白（色號 W01）」已停用')).toBe('Product “棉布 - 白 (color code W01)” is inactive');
  });

  it('tells apart messages that start alike', () => {
    expect(translateServerMessage('訂單 SO1 已取消')).toBe('Order SO1 is cancelled');
    expect(translateServerMessage('訂單 SO1 已取消，不能出貨')).toBe('Order SO1 is cancelled and cannot be shipped');
    expect(translateServerMessage('訂單 SO1 有進行中的採購單 PO2，請先取消採購單')).toContain('open purchase order PO2');
  });

  it('shows an unknown message as the server wrote it', () => {
    expect(translateServerMessage('全新的錯誤')).toBe('全新的錯誤');
  });

  it('is used for every failed call, also for plain error objects', () => {
    expect(apiErrorMessage({ message: '不能停用擁有者' })).toBe('The owner cannot be deactivated');
    expect(apiErrorMessage({}, 'fallback')).toBe('fallback');
  });

  it('leaves Chinese untouched in Chinese', async () => {
    await applyLocale('zh-TW');
    expect(translateServerMessage('訂單 SO1 已取消')).toBe('訂單 SO1 已取消');
  });
});

// Raised by functions that later migrations replaced, or by the public trial form, which stays in Chinese
const NOT_SHOWN = [
  '找不到組織擁有者角色',
  '邀請的角色已失效，請聯絡組織管理員重新發送邀請',
  '新增的布卷需要布卷編號',
  '擁有者角色只能經由轉移擁有權取得',
  '申請太頻繁，請稍後再試',
];

it('has a translation for every message the migrations raise', () => {
  const migrations = Object.values(
    import.meta.glob<string>('../../supabase/migrations/*.sql', { query: '?raw', import: 'default', eager: true }),
  );
  expect(migrations.length).toBeGreaterThan(50);
  const messages = new Set<string>();
  migrations.forEach((sql) => {
    for (const [statement] of sql.matchAll(/(raise\s+exception|api_fail\s*\()[^;]*;/gi)) {
      for (const [, text] of statement.matchAll(/'([^'\n]*[\u4e00-\u9fff][^'\n]*)'/g)) messages.add(text);
    }
  });
  expect(messages.size).toBeGreaterThan(80);
  // 請輸入%s名稱 is only raised for customers and factories; （色號 is a value inside another message
  const shown = [...messages]
    .flatMap((message) => (/^請輸入%s?名稱$/.test(message) ? ['請輸入客戶名稱', '請輸入工廠名稱'] : [message]))
    .filter((message) => message !== '（色號 ' && !NOT_SHOWN.includes(message))
    .map((message) => message.replace(/%s|%/g, '1'));
  expect(shown.filter((message) => !isKnownServerMessage(message))).toEqual([]);
});
