import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { AlertCircle, KeyRound } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import {
  MIN_PASSWORD_LENGTH,
  getPasswordErrorMessage,
  updatePassword,
  validateNewPassword,
} from '@/lib/authService';

// Supabase appends error details to the hash when the recovery link is invalid or expired.
const hasLinkError = (): boolean => {
  const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  return params.has('error') || params.has('error_code');
};

const ResetPassword = () => {
  const { t } = useTranslation(['auth', 'common']);
  const { session, loading } = useAuth();
  const navigate = useNavigate();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [linkError] = useState(hasLinkError);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateNewPassword(newPassword, confirmPassword);
    if (validationError) {
      toast.error(validationError);
      return;
    }

    setIsSaving(true);
    try {
      await updatePassword(newPassword);
      toast.success(t('reset.success'));
      navigate('/dashboard', { replace: true });
    } catch (error) {
      console.error('Password reset error:', error);
      toast.error(getPasswordErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  const renderContent = () => {
    if (loading) {
      return <p className="text-center text-slate-600">{t('reset.verifying')}</p>;
    }

    if (linkError || !session) {
      return (
        <div className="space-y-4">
          <Alert className="border-amber-200 bg-amber-50">
            <AlertCircle className="h-4 w-4 text-amber-600" />
            <AlertDescription className="text-amber-800">
              {t('reset.invalidLink')}
            </AlertDescription>
          </Alert>
          <Button className="w-full" onClick={() => navigate('/login', { replace: true })}>
            {t('reset.backToLogin')}
          </Button>
        </div>
      );
    }

    return (
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-slate-600">
          <Trans
            t={t}
            i18nKey="reset.account"
            values={{ email: session.user.email }}
            components={{ strong: <span className="font-semibold" /> }}
          />
        </p>
        <div className="space-y-2">
          <Label htmlFor="reset-new-password">{t('fields.newPassword')}</Label>
          <Input
            id="reset-new-password"
            type="password"
            autoComplete="new-password"
            placeholder={t('fields.minLength', { min: MIN_PASSWORD_LENGTH })}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            minLength={MIN_PASSWORD_LENGTH}
            required
            autoFocus
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="reset-confirm-password">{t('fields.confirmNewPassword')}</Label>
          <Input
            id="reset-confirm-password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            minLength={MIN_PASSWORD_LENGTH}
            required
          />
        </div>
        <Button type="submit" className="w-full" disabled={isSaving}>
          {isSaving ? t('common:actions.updating') : t('reset.submit')}
        </Button>
      </form>
    );
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 px-4">
      <Card className="w-full max-w-md border-0 shadow-2xl shadow-blue-500/10">
        <CardHeader className="text-center space-y-2">
          <CardTitle className="flex items-center justify-center gap-3 text-2xl font-bold text-slate-800">
            <KeyRound className="h-6 w-6 text-blue-600" />
            {t('reset.title')}
          </CardTitle>
          <CardDescription>{t('reset.description')}</CardDescription>
        </CardHeader>
        <CardContent>{renderContent()}</CardContent>
      </Card>
    </div>
  );
};

export default ResetPassword;
