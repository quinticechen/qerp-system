import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Send } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { UserDialog } from './UserDialog';
import { EnhancedTable, TableColumn } from '@/components/ui/enhanced-table';
import { toast } from 'sonner';
import { useCurrentOrganization } from '@/hooks/useCurrentOrganization';
import { useAuth } from '@/hooks/useAuth';
import { useOrganizationPermissions } from '@/hooks/useOrganizationPermissions';
import { getInvitationRedirectUrl, sendExistingUserInvitationEmail } from '@/hooks/useInvitations';
import { MEMBER_ROLES, ROLE_BADGE_CLASSES, isMemberRole, roleLabel } from '@/lib/roles';
import type { OrganizationMember } from '@/types/organizationMember';
import { useFormat } from '@/hooks/useFormat';
import { apiErrorMessage } from '@/lib/api/client';

// 邀請啟用有效期限：7 天，超過後邀請視為已過期，需由有新增使用者權限的角色重新發送
const INVITATION_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000;

export const UserList = () => {
  const { t } = useTranslation(['user', 'terms', 'common']);
  const { formatDate } = useFormat();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { organizationId, organization, hasOrganization } = useCurrentOrganization();
  const { user: currentUser } = useAuth();
  const currentUserId = currentUser?.id;
  const { hasPermission } = useOrganizationPermissions();
  const canResendInvitation = hasPermission('canCreateUsers');
  const canEditUsers = hasPermission('canEditUsers');

  const { data: users, isLoading } = useQuery({
    queryKey: ['organization_users', organizationId],
    queryFn: async (): Promise<OrganizationMember[]> => {
      if (!organizationId) {
        console.log('No organization ID available');
        return [];
      }

      console.log('Fetching users for organization:', organizationId);
      
      // All memberships of this organization: active, deactivated (so they can be
      // re-enabled) and invitations that haven't been accepted yet
      const { data: userOrgs, error: userOrgsError } = await supabase
        .from('user_organizations')
        .select('user_id, is_active, joined_at, accepted_at, role')
        .eq('organization_id', organizationId);

      if (userOrgsError) {
        console.error('Error fetching user organizations:', userOrgsError);
        throw userOrgsError;
      }

      if (!userOrgs || userOrgs.length === 0) {
        return [];
      }

      // Get user IDs
      const userIds = userOrgs.map(uo => uo.user_id);

      // Get profiles for these users
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, email, full_name, phone, is_active, created_at')
        .in('id', userIds);

      if (profilesError) {
        console.error('Error fetching profiles:', profilesError);
        throw profilesError;
      }

      // Get invitation status (not yet accepted) for these users
      const { data: memberStatus, error: memberStatusError } = await supabase
        .rpc('get_organization_member_status', { _organization_id: organizationId });

      if (memberStatusError) {
        console.error('Error fetching member status:', memberStatusError);
      }

      // Combine the data
      // Invitees have no readable profile until they accept, so they show by email only
      const processedData = userOrgs.map((userOrg): OrganizationMember => {
        const profile = profiles?.find(p => p.id === userOrg.user_id);
        const status = memberStatus?.find(ms => ms.user_id === userOrg.user_id);
        const isPending = status?.is_pending ?? userOrg.accepted_at == null;
        const invitedAt = status?.invited_at;
        const isExpired = isPending && !!invitedAt
          && (Date.now() - new Date(invitedAt).getTime() > INVITATION_EXPIRY_MS);

        const isOwner = userOrg.user_id === organization?.owner_id;
        const memberRole = isMemberRole(userOrg.role) ? userOrg.role : 'viewer';

        return {
          id: userOrg.user_id,
          email: profile?.email ?? status?.email ?? '',
          full_name: profile?.full_name ?? null,
          phone: profile?.phone ?? null,
          // Membership status is per organization; profiles.is_active is per person
          is_active: userOrg.is_active ?? false,
          is_owner: isOwner,
          is_pending: isPending,
          is_expired: isExpired,
          invited_at: invitedAt,
          created_at: profile?.created_at ?? null,
          joined_at: isPending ? null : userOrg.joined_at,
          email_confirmed: status?.email_confirmed ?? true,
          // Invitees already hold the role they were invited with; it takes effect once they accept
          role: isOwner ? 'owner' : memberRole,
        };
      });

      console.log('Fetched organization users:', processedData);
      return processedData;
    },
    enabled: hasOrganization
  });

  // Throws so the dialog stays in edit mode when the change is refused
  const handleToggleUserStatus = async (userId: string, currentStatus: boolean) => {
    if (!organizationId || !currentUserId) return;

    try {
      // 只停用／啟用在目前組織的成員資格，不影響此人在其他組織的狀態；由資料庫檢查權限
      const { error } = await supabase.rpc('set_member_active', {
        _organization_id: organizationId,
        _user_id: userId,
        _is_active: !currentStatus,
      });

      if (error) throw error;

      // 記錄操作日誌
      await supabase
        .from('user_operation_logs')
        .insert({
          operator_id: currentUserId,
          target_user_id: userId,
          operation_type: currentStatus ? 'disable' : 'enable',
          operation_details: {
            organization_id: organizationId,
            previous_status: currentStatus,
            new_status: !currentStatus
          }
        });

      queryClient.invalidateQueries({ queryKey: ['organization_users'] });
      toast.success(currentStatus ? t('list.deactivated') : t('list.activated'));
    } catch (error) {
      toast.error(t('list.actionError', { message: apiErrorMessage(error, t('unknownError')) }));
      throw error;
    }
  };

  const handleView = (user: OrganizationMember) => setSelectedId(user.id);

  const handleResendInvitation = async (user: { id: string; email: string; email_confirmed: boolean }) => {
    if (!organizationId) return;

    try {
      if (user.email_confirmed) {
        // Existing account: resend('signup') does nothing for confirmed emails
        await sendExistingUserInvitationEmail(user.email);
      } else {
        const { error: resendError } = await supabase.auth.resend({
          type: 'signup',
          email: user.email,
          options: { emailRedirectTo: getInvitationRedirectUrl() },
        });
        if (resendError) throw resendError;
      }

      // 重新起算 7 天效期
      const { error: updateError } = await supabase
        .from('user_organizations')
        .update({ invited_at: new Date().toISOString() })
        .eq('user_id', user.id)
        .eq('organization_id', organizationId);

      if (updateError) throw updateError;

      queryClient.invalidateQueries({ queryKey: ['organization_users'] });
      toast.success(t('list.resent'));
    } catch (error) {
      console.error('Error resending invitation:', error);
      toast.error(t('list.resendError', { message: apiErrorMessage(error, t('unknownError')) }));
    }
  };

  const columns: TableColumn[] = [
    {
      key: 'email',
      title: t('email'),
      sortable: true,
      filterable: false,
      render: (value) => <span className="font-medium text-gray-900">{value}</span>
    },
    {
      key: 'full_name', 
      title: t('name'),
      sortable: true,
      filterable: false,
      render: (value) => <span className="text-gray-700">{value || '-'}</span>
    },
    {
      key: 'phone',
      title: t('phone'),
      sortable: true,
      filterable: false,
      render: (value) => <span className="text-gray-700">{value || '-'}</span>
    },
    {
      key: 'role',
      title: t('role'),
      sortable: true,
      filterable: true,
      filterOptions: (['owner', ...MEMBER_ROLES] as const).map((role) => ({ value: role, label: roleLabel(role) })),
      render: (value: OrganizationMember['role']) => (
        <Badge variant="outline" className={`text-xs ${ROLE_BADGE_CLASSES[value]}`}>
          {roleLabel(value)}
        </Badge>
      )
    },
    {
      key: 'is_active',
      title: t('terms:status'),
      sortable: true,
      filterable: true,
      filterOptions: [
        { value: 'true', label: t('terms:active') },
        { value: 'false', label: t('terms:inactive') }
      ],
      render: (value, row) => (
        row.is_pending ? (
          row.is_expired ? (
            <Badge variant="outline" className="bg-red-100 text-red-800 border-red-200">
              {t('invitation.expired')}
            </Badge>
          ) : (
            <Badge variant="outline" className="bg-amber-100 text-amber-800 border-amber-200">
              {t('invitation.pending')}
            </Badge>
          )
        ) : (
          <Badge variant="outline" className={value ? 'bg-green-100 text-green-800 border-green-200' : 'bg-red-100 text-red-800 border-red-200'}>
            {value ? t('terms:active') : t('terms:inactive')}
          </Badge>
        )
      )
    },
    {
      key: 'joined_at',
      title: t('list.joinedAt'),
      sortable: true,
      filterable: false,
      render: (value) => (
        <span className="text-gray-700">
          {value ? formatDate(value) : '-'}
        </span>
      )
    },
    {
      key: 'actions',
      title: t('list.actions'),
      sortable: false,
      filterable: false,
      render: (value, row) => (
        <div className="flex gap-2">
          {row.is_pending && canResendInvitation && (
            <Button
              variant="outline"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                handleResendInvitation(row);
              }}
              className="border-blue-300 text-blue-700 hover:bg-blue-50"
            >
              <Send className="h-4 w-4 mr-1" />
              {t('list.resend')}
            </Button>
          )}
        </div>
      )
    }
  ];

  if (!hasOrganization) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-gray-700">{t('terms:selectOrganization')}</div>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return <div className="text-center py-8 text-gray-500">{t('common:loading')}</div>;
  }

  const selectedUser = (users ?? []).find((user) => user.id === selectedId) ?? null;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-gray-900">{t('list.title')}</CardTitle>
        </CardHeader>
        <CardContent>
          <EnhancedTable
            columns={columns}
            data={users || []}
            loading={isLoading}
            searchPlaceholder={t('list.search')}
            emptyMessage={t('list.empty')}
            onRowClick={handleView}
          />
        </CardContent>
      </Card>

      <UserDialog
        user={selectedUser}
        open={selectedUser !== null}
        onOpenChange={(open) => !open && setSelectedId(null)}
        canEdit={!!selectedUser && (canEditUsers || selectedUser.id === currentUserId)}
        // The owner, yourself and invitees cannot be disabled
        onToggleActive={
          selectedUser && canEditUsers && !selectedUser.is_pending && !selectedUser.is_owner && selectedUser.id !== currentUserId
            ? () => handleToggleUserStatus(selectedUser.id, selectedUser.is_active)
            : undefined
        }
      />
    </div>
  );
};
