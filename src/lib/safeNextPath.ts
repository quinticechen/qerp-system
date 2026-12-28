/**
 * A same-site path to continue to after sign-in or creating an organization, or null.
 * Only absolute paths on this site are accepted ("/checkout?plan=pro"), never "//evil.com" or a URL.
 * Browsers drop tabs and line breaks inside an address ("/<tab>/evil.com" is "//evil.com"), so those are refused too.
 */
export const safeNextPath = (value: string | null | undefined): string | null => {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\') || /[\t\n\r]/.test(value)) return null;
  return value;
};
