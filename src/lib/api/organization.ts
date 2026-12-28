import i18n from '@/i18n';
import { supabase } from '@/integrations/supabase/client';
import { ORGANIZATION_LOGO_BUCKET, logoObjectPath } from '@/lib/organizationLogo';
import { callApi, type ApiChanges } from './client';

// The organization's own details on 組織設定 (docs/API.md, update_organization_info)

// Only the fields present in `changes` are updated; an empty string clears a field
export const updateOrganizationInfo = (organizationId: string, changes: ApiChanges, dryRun = false) =>
  callApi('update_organization_info', { p_organization_id: organizationId, p_changes: changes, p_dry_run: dryRun });

// Upload a logo into the organization's folder and return its path; the bucket refuses other types and files over 2 MB
export const uploadOrganizationLogo = async (organizationId: string, file: File): Promise<string> => {
  const path = logoObjectPath(organizationId, file);
  const { error } = await supabase.storage
    .from(ORGANIZATION_LOGO_BUCKET)
    .upload(path, file, { contentType: file.type, cacheControl: '31536000', upsert: false });
  if (error) throw new Error(i18n.t('organization:logo.uploadError'));
  return path;
};

// Best effort: a leftover file only takes space, so a failure here is not shown to the user
export const deleteOrganizationLogo = async (path: string): Promise<void> => {
  await supabase.storage.from(ORGANIZATION_LOGO_BUCKET).remove([path]);
};

export const organizationLogoUrl = (path: string): string =>
  supabase.storage.from(ORGANIZATION_LOGO_BUCKET).getPublicUrl(path).data.publicUrl;
