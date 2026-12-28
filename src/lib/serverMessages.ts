import i18n from '@/i18n';
import { DEFAULT_LOCALE } from '@/i18n/locales';

// The database writes its error messages in Chinese, with the values already filled in. The texts of
// errors:server are those same sentences, so a message is recognised by its Chinese wording and shown
// in the Interface Locale; one that is not listed is shown as the server wrote it.

interface MessagePattern {
  key: string;
  pattern: RegExp;
}

const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// "產品「{{name}}」已停用" → /^產品「(?<name>.+)」已停用$/
const toPattern = (template: string): RegExp => {
  const parts = template.split(/\{\{(\w+)\}\}/);
  return new RegExp(`^${parts.map((part, index) => (index % 2 ? `(?<${part}>.+)` : escapeRegExp(part))).join('')}$`, 's');
};

let patterns: MessagePattern[] | null = null;

const messagePatterns = (): MessagePattern[] => {
  patterns ??= Object.entries(i18n.getResource(DEFAULT_LOCALE, 'errors', 'server') as Record<string, string>)
    // The most specific sentence first, so a name inside another sentence cannot match a shorter one
    .sort(([, a], [, b]) => b.replace(/\{\{\w+\}\}/g, '').length - a.replace(/\{\{\w+\}\}/g, '').length)
    .map(([key, template]) => ({ key, pattern: toPattern(template) }));
  return patterns;
};

// Product labels carry their color code as （色號 …）
const localizeValue = (value: string): string =>
  value.replace(/（色號 ([^）]+)）/g, (_, code: string) => i18n.t('errors:colorCode', { code }));

/** A message from the database in the Interface Locale, with its names and numbers kept. */
export const translateServerMessage = (message: string): string => {
  if (i18n.language === DEFAULT_LOCALE) return message;
  for (const { key, pattern } of messagePatterns()) {
    const match = pattern.exec(message);
    if (!match) continue;
    const values = Object.fromEntries(Object.entries(match.groups ?? {}).map(([name, value]) => [name, localizeValue(value)]));
    return i18n.t(`errors:server.${key}`, { defaultValue: message, ...values });
  }
  return message;
};

/** Whether a Chinese message from the database has a translation. */
export const isKnownServerMessage = (message: string): boolean => messagePatterns().some(({ pattern }) => pattern.test(message));
