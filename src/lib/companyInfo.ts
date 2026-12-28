/**
 * Who runs QERP: shown in the footer and the legal pages. A production build fails while something is
 * missing (vite-plugin-public-pages.ts), so the legal pages never go live without a way to contact us.
 */
export const COMPANY = {
  legalName: 'QWIZ AI LLC',
  email: 'quinticechen@gmail.com',
  address: '',
};

/** The version people agree to. Change it when the terms or the privacy policy change. */
export const LEGAL_UPDATED = '2026-12-28';

export const missingCompanyInfo = (): string[] =>
  Object.entries(COMPANY).filter(([, value]) => !value).map(([field]) => field);
