
import React, { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useOrganizationContext } from '@/contexts/OrganizationContext';
import { hasRenewingSubscription, useOrganizationEntitlement } from '@/hooks/useOrganizationEntitlement';
import { apiErrorMessage } from '@/lib/api/client';

interface DeleteOrganizationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const DeleteOrganizationDialog = ({ open, onOpenChange }: DeleteOrganizationDialogProps) => {
  const { t } = useTranslation(['organization', 'terms', 'common']);
  const { toast } = useToast();
  const navigate = useNavigate();
  const { currentOrganization, refreshOrganizations } = useOrganizationContext();
  const [confirmText, setConfirmText] = useState('');
  const [understood, setUnderstood] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Deleting the organization does not stop Stripe, so the subscription has to be cancelled first.
  // Unknown (loading or failed) counts as not deletable.
  const { data: entitlement, isSuccess: billingKnown } = useOrganizationEntitlement(open ? currentOrganization?.id : undefined);
  const subscribed = !!entitlement && hasRenewingSubscription(entitlement);

  const orgName = currentOrganization?.name ?? '';
  const canDelete = billingKnown && !subscribed && understood && confirmText === orgName && !isDeleting;

  const resetState = () => {
    setConfirmText('');
    setUnderstood(false);
  };

  const handleOpenChange = (next: boolean) => {
    if (!isDeleting) {
      if (!next) resetState();
      onOpenChange(next);
    }
  };

  const handleDelete = async () => {
    if (!currentOrganization || !canDelete) return;

    setIsDeleting(true);
    try {
      const { error } = await supabase.rpc('delete_organization', {
        _organization_id: currentOrganization.id,
        _confirm_name: confirmText,
      });

      if (error) throw error;

      toast({
        title: t('delete.deletedTitle'),
        description: t('delete.deleted', { name: orgName }),
      });

      try {
        localStorage.removeItem('currentOrganizationId');
      } catch {
        // ignore storage errors
      }

      resetState();
      onOpenChange(false);
      await refreshOrganizations();
      navigate('/', { replace: true });
    } catch (error) {
      console.error('Error deleting organization:', error);
      toast({
        title: t('delete.error'),
        description: apiErrorMessage(error, t('create.tryLater')),
        variant: 'destructive',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-red-600">
            <AlertTriangle size={20} />
            {t('delete.action')}
          </DialogTitle>
          <DialogDescription>
            {t('delete.warning', { name: orgName })}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {subscribed && <p role="alert" className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">{t('delete.subscribed')}</p>}
          <div className="space-y-2">
            <Label htmlFor="confirm-org-name">
              <Trans t={t} i18nKey="delete.confirmName" values={{ name: orgName }} components={{ name: <span className="font-semibold" /> }} />
            </Label>
            <Input
              id="confirm-org-name"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder={orgName}
              disabled={isDeleting}
              autoComplete="off"
            />
          </div>

          <div className="flex items-start gap-2">
            <Checkbox
              id="confirm-understood"
              checked={understood}
              onCheckedChange={(checked) => setUnderstood(checked === true)}
              disabled={isDeleting}
            />
            <Label htmlFor="confirm-understood" className="text-sm font-normal leading-snug cursor-pointer">
              {t('delete.understood')}
            </Label>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isDeleting}
          >
            {t('common:actions.cancel')}
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleDelete}
            disabled={!canDelete}
          >
            {isDeleting ? t('delete.pending') : t('delete.confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
