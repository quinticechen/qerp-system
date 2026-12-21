import { callApi, type ApiChanges } from './client';

// The organization's own details on 組織設定 (docs/API.md, update_organization_info)

// Only the fields present in `changes` are updated; an empty string clears a field
export const updateOrganizationInfo = (organizationId: string, changes: ApiChanges, dryRun = false) =>
  callApi('update_organization_info', { p_organization_id: organizationId, p_changes: changes, p_dry_run: dryRun });
