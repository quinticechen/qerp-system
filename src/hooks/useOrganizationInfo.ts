import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useOrganizationContext } from '@/contexts/OrganizationContext';
import type { ApiChanges } from '@/lib/api/client';
import { deleteOrganizationLogo, updateOrganizationInfo, uploadOrganizationLogo } from '@/lib/api/organization';
import type { OrganizationInfo } from '@/lib/organizationInfoForm';

export const organizationInfoQueryKey = (organizationId: string | undefined) => ['organization-info', organizationId];

/** What happens to the logo when the form is saved */
export type LogoEdit = { kind: 'keep' } | { kind: 'replace'; file: File } | { kind: 'remove' };

export interface OrganizationInfoUpdate {
  changes: ApiChanges;
  logo: LogoEdit;
  // The logo saved before this edit, deleted from Storage once it is replaced or removed
  previousLogoPath: string | null;
}

/** The organization's name, address, phone, fax, tax ID, bank account, logo and Default Locale. */
export const useOrganizationInfo = (organizationId: string | undefined) =>
  useQuery({
    queryKey: organizationInfoQueryKey(organizationId),
    enabled: !!organizationId,
    queryFn: async (): Promise<OrganizationInfo> => {
      const { data, error } = await supabase
        .from('organizations')
        .select('id, name, address, phone, fax, tax_id, bank_account, logo_path, default_locale')
        .eq('id', organizationId!)
        .single();
      if (error) throw error;
      return data;
    },
  });

/**
 * Save the changed fields through update_organization_info. A new logo is uploaded first and its path
 * saved with the other fields; if saving fails the upload is deleted again. Then the card and the header
 * (organization switcher) refresh.
 */
export const useUpdateOrganizationInfo = (organizationId: string | undefined) => {
  const queryClient = useQueryClient();
  const { refreshOrganizations } = useOrganizationContext();
  return useMutation({
    mutationFn: async ({ changes, logo, previousLogoPath }: OrganizationInfoUpdate) => {
      const allChanges: ApiChanges = { ...changes };
      let uploadedPath: string | null = null;
      if (logo.kind === 'replace') {
        uploadedPath = await uploadOrganizationLogo(organizationId!, logo.file);
        allChanges.logo_path = uploadedPath;
      } else if (logo.kind === 'remove') {
        allChanges.logo_path = '';
      }

      try {
        await updateOrganizationInfo(organizationId!, allChanges);
      } catch (error) {
        if (uploadedPath) await deleteOrganizationLogo(uploadedPath);
        throw error;
      }

      if (logo.kind !== 'keep' && previousLogoPath) await deleteOrganizationLogo(previousLogoPath);
      return allChanges;
    },
    onSuccess: async (allChanges) => {
      await queryClient.invalidateQueries({ queryKey: organizationInfoQueryKey(organizationId) });
      // The name and logo also show in the header's organization switcher; the Default Locale changes the interface
      if (['name', 'logo_path', 'default_locale'].some((key) => key in allChanges)) await refreshOrganizations({ silent: true });
    },
  });
};
