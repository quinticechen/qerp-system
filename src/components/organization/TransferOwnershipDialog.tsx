
import React from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { useForm } from 'react-hook-form';
import { useToast } from '@/hooks/use-toast';
import { useOrganizationContext } from '@/contexts/OrganizationContext';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import { useCurrentOrganization } from '@/hooks/useCurrentOrganization';
import { apiErrorMessage } from '@/lib/api/client';

interface TransferOwnershipDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

interface TransferForm {
  new_owner_id: string;
}

export const TransferOwnershipDialog = ({ open, onOpenChange, onSuccess }: TransferOwnershipDialogProps) => {
  const { t } = useTranslation(['organization', 'terms', 'common']);
  const { handleSubmit, setValue, watch, formState: { isSubmitting } } = useForm<TransferForm>();
  const { toast } = useToast();
  const { currentOrganization } = useOrganizationContext();
  const { organizationId } = useCurrentOrganization();
  
  const selectedUserId = watch('new_owner_id');

  // 獲取組織成員列表（排除當前擁有者）
  const { data: members = [] } = useQuery({
    queryKey: ['organization-members-for-transfer', organizationId],
    queryFn: async () => {
      if (!organizationId || !currentOrganization) return [];

      // 獲取組織成員
      const { data: userOrgs, error: userOrgsError } = await supabase
        .from('user_organizations')
        .select('user_id')
        .eq('organization_id', organizationId)
        .eq('is_active', true)
        .neq('user_id', currentOrganization.owner_id);

      if (userOrgsError) throw userOrgsError;

      if (!userOrgs || userOrgs.length === 0) return [];

      const userIds = userOrgs.map(uo => uo.user_id);

      // 獲取用戶資料
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, email, full_name')
        .in('id', userIds)
        .eq('is_active', true);

      if (profilesError) throw profilesError;

      return profiles || [];
    },
    enabled: !!organizationId && !!currentOrganization && open
  });

  const onSubmit = async (data: TransferForm) => {
    if (!currentOrganization) return;

    try {
      // 更新 owner_id、新舊擁有者的角色調整、寫操作紀錄全部收進一個
      // transaction 式 RPC：任何一步失敗就整個 rollback，不會讓
      // organizations.owner_id 跟 user_organizations.role 兩邊對不起來；
      // 舊擁有者會改為管理員，不會轉移後變成無角色。
      const { error } = await supabase.rpc('transfer_organization_ownership', {
        _organization_id: currentOrganization.id,
        _new_owner_id: data.new_owner_id,
      });

      if (error) throw error;

      toast({
        title: t('transfer.doneTitle'),
        description: t('transfer.done'),
      });

      onOpenChange(false);
      onSuccess();
    } catch (error: any) {
      console.error('Error transferring ownership:', error);
      toast({
        title: t('transfer.errorTitle'),
        description: apiErrorMessage(error, t('transfer.error')),
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('transfer.title')}</DialogTitle>
          <DialogDescription>
            {t('transfer.description')}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="new_owner_id">{t('transfer.newOwner')}</Label>
            <Select onValueChange={(value) => setValue('new_owner_id', value)} value={selectedUserId}>
              <SelectTrigger id="new_owner_id">
                <SelectValue placeholder={t('transfer.selectMember')} />
              </SelectTrigger>
              <SelectContent>
                {members.map((member) => (
                  <SelectItem key={member.id} value={member.id}>
                    {member.full_name || member.email}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {members.length === 0 && (
              <p className="text-sm text-gray-500">{t('transfer.noMembers')}</p>
            )}
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-md p-3">
            <p className="text-sm text-amber-800">
              <Trans t={t} i18nKey="transfer.warning" components={{ strong: <strong /> }} />
            </p>
          </div>

          <div className="flex justify-end space-x-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              {t('common:actions.cancel')}
            </Button>
            <Button 
              type="submit" 
              variant="destructive"
              disabled={isSubmitting || !selectedUserId || members.length === 0}
            >
              {isSubmitting ? t('transfer.pending') : t('transfer.confirm')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
