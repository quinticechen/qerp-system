import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useCurrentOrganization } from '@/hooks/useCurrentOrganization';
import { useAuth } from '@/hooks/useAuth';
import { MEMBER_ROLES, ROLE_BADGE_CLASSES, isMemberRole, roleDescription, roleLabel, type MemberRole } from '@/lib/roles';
import type { OrganizationMember } from '@/types/organizationMember';
import { RecordDialog } from '@/components/common/RecordDialog';
import { DetailSection } from '@/components/common/DetailSection';
import { DetailField } from '@/components/common/DetailField';
import { FormField } from '@/components/common/FormField';
import { ActiveToggleButton } from '@/components/common/ActiveToggleButton';
import { useFormat } from '@/hooks/useFormat';
import { apiErrorMessage } from '@/lib/api/client';

interface UserDialogProps {
  // Pass the row from the latest list data so the view shows saved changes
  user: OrganizationMember | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // Anyone can edit their own name and phone; editing others needs canEditUsers
  canEdit: boolean;
  // Disable or re-enable the membership; leave out when not allowed (the owner, yourself, invitees)
  onToggleActive?: () => Promise<void>;
}

const StatusBadge = ({ user }: { user: OrganizationMember }) => {
  const { t } = useTranslation(['user', 'terms', 'common']);
  if (user.is_pending) {
    return user.is_expired ? (
      <Badge variant="outline" className="border-red-200 bg-red-100 text-red-800">{t('invitation.expired')}</Badge>
    ) : (
      <Badge variant="outline" className="border-amber-200 bg-amber-100 text-amber-800">{t('invitation.pending')}</Badge>
    );
  }
  return (
    <Badge variant="outline" className={user.is_active ? 'border-green-200 bg-green-100 text-green-800' : 'border-red-200 bg-red-100 text-red-800'}>
      {user.is_active ? t('terms:active') : t('terms:inactive')}
    </Badge>
  );
};

export const UserDialog = ({ user, open, onOpenChange, canEdit, onToggleActive }: UserDialogProps) => {
  const { t } = useTranslation(['user', 'terms', 'common']);
  const { formatDateTime } = useFormat();
  const queryClient = useQueryClient();
  const { organizationId } = useCurrentOrganization();
  const { user: currentUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<MemberRole | ''>('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setEditing(false);
  }, [open, user?.id]);

  if (!user) return null;

  // Nobody can change their own role or the owner's (enforced again by set_member_role)
  const canChangeRole = !user.is_owner && user.id !== currentUser?.id;
  // Others' name and phone belong to them until they join, and again once deactivated (enforced by RLS on profiles)
  const canEditProfile = user.id === currentUser?.id || user.is_active;
  const profileHint = canEditProfile ? undefined : t('dialog.profileLocked');
  const description = user.is_owner
    ? t('dialog.ownerDescription')
    : roleDescription(user.role);

  const startEditing = () => {
    setFullName(user.full_name || '');
    setPhone(user.phone || '');
    setRole(isMemberRole(user.role) ? user.role : '');
    setEditing(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (canEditProfile) {
        const { error: profileError } = await supabase.from('profiles').update({ full_name: fullName, phone }).eq('id', user.id);
        if (profileError) throw profileError;
      }

      // 角色有變更時才更新，由資料庫檢查權限
      if (canChangeRole && role && role !== user.role) {
        const { error: roleError } = await supabase.rpc('set_member_role', {
          _organization_id: organizationId,
          _user_id: user.id,
          _role: role,
        });
        if (roleError) throw roleError;
      }

      await supabase.from('user_operation_logs').insert({
        operator_id: currentUser?.id,
        target_user_id: user.id,
        operation_type: 'update',
        operation_details: canEditProfile ? { full_name: fullName, phone, role } : { role },
      });

      await queryClient.invalidateQueries({ queryKey: ['organization_users'] });
      toast.success(t('dialog.updated'));
      setEditing(false);
    } catch (error) {
      toast.error(t('dialog.updateError', { message: apiErrorMessage(error, t('unknownError')) }));
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async () => {
    if (!onToggleActive) return;
    setSaving(true);
    try {
      await onToggleActive();
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <RecordDialog
      open={open}
      onOpenChange={onOpenChange}
      mode={editing ? 'edit' : 'view'}
      title={editing ? t('dialog.edit') : t('dialog.details')}
      description={user.email}
      size="lg"
      history={{ recordId: user.id }}
      onEdit={canEdit ? startEditing : undefined}
      onCancelEdit={() => setEditing(false)}
      onSubmit={handleSave}
      submitting={saving}
      editActions={
        onToggleActive && <ActiveToggleButton isActive={user.is_active} subject={t('dialog.subject')} onToggle={handleToggle} disabled={saving} />
      }
    >
      {editing ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <DetailField label={t('email')}>{user.email}</DetailField>
          <FormField label={t('name')} htmlFor="user-full-name" hint={profileHint}>
            <Input id="user-full-name" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder={canEditProfile ? t('namePlaceholder') : undefined} disabled={!canEditProfile} />
          </FormField>
          <FormField label={t('phone')} htmlFor="user-phone" hint={profileHint}>
            <Input id="user-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={canEditProfile ? t('phonePlaceholder') : undefined} disabled={!canEditProfile} />
          </FormField>
          <FormField
            label={t('role')}
            htmlFor="user-role"
            hint={
              canChangeRole
                ? role && roleDescription(role)
                : user.is_owner
                  ? t('dialog.ownerLocked')
                  : t('dialog.selfLocked')
            }
          >
            {canChangeRole ? (
              <Select value={role} onValueChange={(value) => setRole(value as MemberRole)}>
                <SelectTrigger id="user-role">
                  <SelectValue placeholder={t('selectRole')} />
                </SelectTrigger>
                <SelectContent>
                  {MEMBER_ROLES.map((option) => (
                    <SelectItem key={option} value={option}>
                      {roleLabel(option)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input id="user-role" value={roleLabel(user.role)} disabled className="bg-gray-50" />
            )}
          </FormField>
        </div>
      ) : (
        <>
          <DetailSection title={t('dialog.basicInfo')} fields>
            <DetailField label={t('email')}>{user.email}</DetailField>
            <DetailField label={t('name')}>{user.full_name}</DetailField>
            <DetailField label={t('phone')}>{user.phone}</DetailField>
            <DetailField label={t('terms:status')}>
              <StatusBadge user={user} />
            </DetailField>
          </DetailSection>

          <DetailSection title={t('dialog.rolePermissions')}>
            <div className="flex items-center gap-3 rounded-lg border p-3">
              <Badge variant="outline" className={ROLE_BADGE_CLASSES[user.role]}>
                {roleLabel(user.role)}
              </Badge>
              <p className="text-sm text-gray-600">{description}</p>
            </div>
            {user.is_pending && <p className="text-sm text-gray-500">{t('dialog.pendingRole')}</p>}
          </DetailSection>

          <DetailSection title={t('dialog.timestamps')} fields>
            <DetailField label={t('terms:createdAt')}>{user.created_at ? formatDateTime(user.created_at) : null}</DetailField>
            <DetailField label={t('dialog.updatedAt')}>{user.updated_at ? formatDateTime(user.updated_at) : null}</DetailField>
          </DetailSection>
        </>
      )}
    </RecordDialog>
  );
};
