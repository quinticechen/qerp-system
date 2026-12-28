import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useOrganizationPermissions } from '@/hooks/useOrganizationPermissions';
import { useOrganizationContext } from '@/contexts/OrganizationContext';
import { useRolePermissions } from '@/hooks/useRolePermissions';
import { useRoleMemberCounts } from '@/hooks/useRoleMemberCounts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TransferOwnershipDialog } from './TransferOwnershipDialog';
import { ArrowRightLeft } from 'lucide-react';
import { PERMISSION_GROUPS, type PermissionAction, type PermissionGroup } from '@/lib/permissionLabels';
import { ROLE_BADGE_CLASSES, roleDescription, roleLabel, type OrganizationRole } from '@/lib/roles';

const COLUMNS: OrganizationRole[] = ['owner', 'admin', 'editor', 'viewer'];

// Read-only overview of the four fixed roles (docs/requirements/MULTI_TENANT_RBAC.md §4.2). Roles are assigned in user management.
export const OrganizationRoleManagement = () => {
  const { currentOrganization, refreshOrganizations } = useOrganizationContext();
  const { t } = useTranslation(['organization', 'terms', 'common']);
  const { isOwner } = useOrganizationPermissions();
  const [transferDialogOpen, setTransferDialogOpen] = useState(false);
  const { data: rolePermissions, isLoading, error } = useRolePermissions();
  const { data: memberCounts, refetch: refetchCounts } = useRoleMemberCounts(
    currentOrganization?.id,
    currentOrganization?.owner_id,
  );

  if (!currentOrganization) {
    return <div>{t('terms:selectOrganization')}</div>;
  }

  // The owner holds the admin set; other roles hold what role_permissions lists for them
  const holds = (role: OrganizationRole, key: string) =>
    !!rolePermissions && rolePermissions[role === 'owner' ? 'admin' : role].has(key);

  const describe = (role: OrganizationRole, permissions: readonly { key: string; action: PermissionAction }[]) => {
    const actions = permissions.filter((permission) => holds(role, permission.key)).map((permission) => t(`roles.action.${permission.action}`));
    return actions.length > 0 ? actions.join(t('roles.separator')) : '–';
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-800">{t('roles.title')}</h2>
        {isOwner && (
          <Button variant="outline" onClick={() => setTransferDialogOpen(true)}>
            <ArrowRightLeft className="mr-2 h-4 w-4" />
            {t('transfer.action')}
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((role) => (
          <Card key={role}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <Badge variant="outline" className={ROLE_BADGE_CLASSES[role]}>
                  {roleLabel(role)}
                </Badge>
                <span className="text-sm text-gray-600">{t('roles.members', { count: memberCounts?.[role] ?? 0 })}</span>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">{roleDescription(role)}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t('roles.features')}</CardTitle>
          <CardDescription>
            {t('roles.featuresHint')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="py-4 text-center text-gray-500">{t('common:loading')}</div>
          ) : error ? (
            <div className="py-4 text-center text-red-600">{t('roles.loadError')}</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('roles.feature')}</TableHead>
                  {COLUMNS.map((role) => (
                    <TableHead key={role} className="whitespace-nowrap">{roleLabel(role)}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {(Object.keys(PERMISSION_GROUPS) as PermissionGroup[]).map((group) => (
                  <TableRow key={group}>
                    <TableCell className="whitespace-nowrap font-medium">{group === 'organization' ? t('roles.organizationGroup') : t(`common:nav.${group}`)}</TableCell>
                    {COLUMNS.map((role) => (
                      <TableCell key={role} className="whitespace-nowrap text-gray-700">
                        {describe(role, PERMISSION_GROUPS[group])}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
                <TableRow>
                  <TableCell className="whitespace-nowrap font-medium">{t('roles.ownerOnly')}</TableCell>
                  {COLUMNS.map((role) => (
                    <TableCell key={role} className="text-gray-700">
                      {role === 'owner' ? t('roles.allowed') : '–'}
                    </TableCell>
                  ))}
                </TableRow>
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <TransferOwnershipDialog
        open={transferDialogOpen}
        onOpenChange={setTransferDialogOpen}
        // Reload the organization so its owner_id, and with it everyone's permissions, are current
        onSuccess={() => {
          refreshOrganizations();
          refetchCounts();
        }}
      />
    </div>
  );
};
