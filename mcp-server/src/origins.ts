/** Browser origins allowed to call this server. */

export const PRODUCTION_APP_ORIGIN = "https://qerp.qwizai.com";

const ALLOWED_ORIGINS = new Set([
  "http://localhost:8080",
  "http://localhost:5174",
  "http://localhost:3000",
  PRODUCTION_APP_ORIGIN,
]);

// Vercel builds every branch at weave-flow-erp-system-<hash or git-branch>-<team>.vercel.app
const PREVIEW_ORIGIN = /^https:\/\/weave-flow-erp-system-[a-z0-9-]+-quintices-projects-70aef97b\.vercel\.app$/;

export const isPreviewOrigin = (origin: string): boolean => PREVIEW_ORIGIN.test(origin);

export const isAllowedOrigin = (origin: string): boolean => ALLOWED_ORIGINS.has(origin) || isPreviewOrigin(origin);
