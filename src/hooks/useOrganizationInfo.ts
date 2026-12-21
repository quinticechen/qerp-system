import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useOrganizationContext } from '@/contexts/OrganizationContext';
import type { ApiChanges } from '@/lib/api/client';
import { updateOrganizationInfo } from '@/lib/api/organization';
import type { OrganizationInfo } from '@/lib/organizationInfoForm';

export const organizationInfoQueryKey = (organizationId: string | undefined) => ['organization-info', organizationId];

/** The organization's name, address, phone, fax, tax ID and bank account. */
export const useOrganizationInfo = (organizationId: string | undefined) =>
  useQuery({
    queryKey: organizationInfoQueryKey(organizationId),
    enabled: !!organizationId,
    queryFn: async (): Promise<OrganizationInfo> => {
      const { data, error } = await supabase
        .from('organizations')
        .select('id, name, address, phone, fax, tax_id, bank_account')
        .eq('id', organizationId!)
        .single();
      if (error) throw error;
      return data;
    },
  });

/** Save changed fields through update_organization_info, then refresh the card and the organization switcher. */
export const useUpdateOrganizationInfo = (organizationId: string | undefined) => {
  const queryClient = useQueryClient();
  const { refreshOrganizations } = useOrganizationContext();
  return useMutation({
    mutationFn: (changes: ApiChanges) => updateOrganizationInfo(organizationId!, changes),
    onSuccess: async (_result, changes) => {
      await queryClient.invalidateQueries({ queryKey: organizationInfoQueryKey(organizationId) });
      // The name also shows in the sidebar's organization switcher
      if ('name' in changes) await refreshOrganizations({ silent: true });
    },
  });
};
