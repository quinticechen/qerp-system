// Organization logo rules (docs/requirements/ORGANIZATION_INFO.md §5).
// The organization-logos bucket enforces the same type and size limits on the server.

export const ORGANIZATION_LOGO_BUCKET = 'organization-logos';
export const MAX_LOGO_BYTES = 2 * 1024 * 1024;
export const LOGO_FILE_TYPES: Record<string, 'png' | 'jpg'> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
};
// For <input accept>
export const LOGO_ACCEPT = 'image/png,image/jpeg,.png,.jpg,.jpeg';
export const LOGO_HINT = 'PNG 或 JPG，檔案大小上限 2 MB';

// The message to show for a file that cannot be used, or null when it is fine
export const validateLogoFile = (file: Pick<File, 'type' | 'size'>): string | null => {
  if (!LOGO_FILE_TYPES[file.type]) return '只能上傳 PNG 或 JPG 圖片';
  if (file.size > MAX_LOGO_BYTES) return '圖片不可超過 2 MB';
  return null;
};

// A new name for every upload, so browsers never show a cached older logo
export const logoObjectPath = (organizationId: string, file: Pick<File, 'type'>, now = Date.now()): string =>
  `${organizationId}/logo-${now}.${LOGO_FILE_TYPES[file.type]}`;
