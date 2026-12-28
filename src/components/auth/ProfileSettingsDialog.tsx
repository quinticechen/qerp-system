import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/hooks/useAuth';
import {
  MIN_PASSWORD_LENGTH,
  getPasswordErrorMessage,
  hasEmailPassword,
  updatePassword,
  validateNewPassword,
  verifyCurrentPassword,
} from '@/lib/authService';
import { DeletionRequest } from '@/components/legal/DeletionRequest';
import { PreferredLocaleField } from './PreferredLocaleField';

interface ProfileSettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ProfileSettingsDialog = ({ open, onOpenChange }: ProfileSettingsDialogProps) => {
  const { t } = useTranslation(['settings', 'auth', 'common']);
  const { user } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const requiresCurrentPassword = user ? hasEmailPassword(user) : true;
  const fullName = (user?.user_metadata?.full_name as string | undefined) ?? '';

  const resetForm = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) resetForm();
    onOpenChange(nextOpen);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.email) return;

    if (requiresCurrentPassword && !currentPassword) {
      toast.error(t('profile.missingCurrentPassword'));
      return;
    }
    const validationError = validateNewPassword(newPassword, confirmPassword);
    if (validationError) {
      toast.error(validationError);
      return;
    }

    setIsSaving(true);
    try {
      if (requiresCurrentPassword) {
        const isValid = await verifyCurrentPassword(user.email, currentPassword);
        if (!isValid) {
          toast.error(t('profile.wrongCurrentPassword'));
          return;
        }
      }
      await updatePassword(newPassword);
      toast.success(t('profile.passwordUpdated'));
      handleOpenChange(false);
    } catch (error) {
      console.error('Password update error:', error);
      toast.error(getPasswordErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('profile.title')}</DialogTitle>
          <DialogDescription>{t('profile.description')}</DialogDescription>
        </DialogHeader>

        <div className="space-y-1 text-sm">
          <p>
            <span className="text-muted-foreground">{t('profile.email')}</span>
            {user?.email}
          </p>
          {fullName && (
            <p>
              <span className="text-muted-foreground">{t('profile.fullName')}</span>
              {fullName}
            </p>
          )}
        </div>

        {user && <PreferredLocaleField user={user} />}

        <Separator />

        <form onSubmit={handleSubmit} className="space-y-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <KeyRound className="h-4 w-4" />
            {requiresCurrentPassword ? t('profile.changePassword') : t('profile.setPassword')}
          </h3>
          {!requiresCurrentPassword && (
            <p className="text-xs text-muted-foreground">
              {t('profile.thirdPartyHint')}
            </p>
          )}

          {requiresCurrentPassword && (
            <div className="space-y-2">
              <Label htmlFor="current-password">{t('profile.currentPassword')}</Label>
              <Input
                id="current-password"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="new-password">{t('auth:fields.newPassword')}</Label>
            <Input
              id="new-password"
              type="password"
              autoComplete="new-password"
              placeholder={t('auth:fields.minLength', { min: MIN_PASSWORD_LENGTH })}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={MIN_PASSWORD_LENGTH}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm-new-password">{t('auth:fields.confirmNewPassword')}</Label>
            <Input
              id="confirm-new-password"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              minLength={MIN_PASSWORD_LENGTH}
              required
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
              {t('common:actions.cancel')}
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? t('common:actions.updating') : t('profile.submitPassword')}
            </Button>
          </DialogFooter>
        </form>

        <Separator />

        <DeletionRequest email={user?.email ?? ''} />
      </DialogContent>
    </Dialog>
  );
};

export default ProfileSettingsDialog;
