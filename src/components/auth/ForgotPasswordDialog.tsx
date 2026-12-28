import { useEffect, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Mail } from 'lucide-react';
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
import { getPasswordErrorMessage, sendPasswordResetEmail } from '@/lib/authService';

interface ForgotPasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultEmail?: string;
}

const ForgotPasswordDialog = ({ open, onOpenChange, defaultEmail = '' }: ForgotPasswordDialogProps) => {
  const { t } = useTranslation(['auth', 'common']);
  const [email, setEmail] = useState(defaultEmail);
  const [isSending, setIsSending] = useState(false);
  const [sent, setSent] = useState(false);

  // Start each opening fresh, prefilled with the email typed on the login form.
  useEffect(() => {
    if (open) {
      setEmail(defaultEmail);
      setSent(false);
    }
  }, [open, defaultEmail]);

  const handleOpenChange = (nextOpen: boolean) => {
    onOpenChange(nextOpen);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      toast.error(t('forgot.missingEmail'));
      return;
    }

    setIsSending(true);
    try {
      await sendPasswordResetEmail(trimmedEmail);
      setSent(true);
      toast.success(t('forgot.sentToast'));
    } catch (error) {
      console.error('Password reset email error:', error);
      toast.error(getPasswordErrorMessage(error));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('forgot.title')}</DialogTitle>
          <DialogDescription>
            {t('forgot.description')}
          </DialogDescription>
        </DialogHeader>

        {sent ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              <Trans
                t={t}
                i18nKey="forgot.sent"
                values={{ email: email.trim() }}
                components={{ strong: <span className="font-semibold" /> }}
              />
            </p>
            <DialogFooter>
              <Button onClick={() => handleOpenChange(false)}>{t('common:actions.close')}</Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="reset-email">{t('fields.email')}</Label>
              <Input
                id="reset-email"
                type="email"
                placeholder={t('fields.emailPlaceholder')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
                {t('common:actions.cancel')}
              </Button>
              <Button type="submit" disabled={isSending}>
                <Mail className="mr-2 h-4 w-4" />
                {isSending ? t('forgot.submitting') : t('forgot.submit')}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ForgotPasswordDialog;
