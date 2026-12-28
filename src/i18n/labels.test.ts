import { afterEach, describe, expect, it } from 'vitest';
import { productCategoryLabel } from '@/lib/api/products';
import { qualityLabel } from '@/lib/fabricQuality';
import { validatePartnerForm, EMPTY_PARTNER_FORM } from '@/lib/partnerForm';
import { roleLabel, roleNameLabel } from '@/lib/roles';
import { statusLabel, statusOptions } from '@/lib/statusLabels';
import { applyLocale } from '.';

// Labels of stored codes must follow the language chosen at the moment they are shown
describe('labels of stored values', () => {
  afterEach(() => applyLocale('zh-TW'));

  it('follow the interface language', async () => {
    expect(statusLabel('order', 'factory_ordered')).toBe('已向工廠下單');
    expect(qualityLabel('defective')).toBe('瑕疵');
    await applyLocale('en');
    expect(statusLabel('order', 'factory_ordered')).toBe('Ordered from factory');
    expect(statusOptions('shipping')).toEqual([
      { value: 'shipped', label: 'Shipped' },
      { value: 'cancelled', label: 'Cancelled' },
    ]);
    expect(qualityLabel('A')).toBe('Grade A');
    expect(productCategoryLabel('紗線')).toBe('Yarn');
    expect(roleLabel('viewer')).toBe('Viewer');
    expect(validatePartnerForm(EMPTY_PARTNER_FORM, 'factory').name).toBe('Enter the factory name');
  });

  it('translate role names the database returns in Chinese', async () => {
    await applyLocale('en');
    expect(roleNameLabel('管理員')).toBe('Admin');
    expect(roleNameLabel('倉管')).toBe('倉管');
  });

  it('show values without a translation as they are', async () => {
    await applyLocale('en');
    expect(statusLabel('order', 'unknown')).toBe('unknown');
    expect(statusLabel('order', null)).toBe('-');
    expect(qualityLabel('E')).toBe('E');
    expect(productCategoryLabel('皮革')).toBe('皮革');
  });
});
