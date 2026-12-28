import type { User } from '@supabase/supabase-js';
import i18n from '@/i18n';
import type { Locale } from '@/i18n/locales';
import { supabase } from '@/integrations/supabase/client';

export const MIN_PASSWORD_LENGTH = 6;

export const RESET_PASSWORD_PATH = '/reset-password';

// Sends a recovery email; the link lands on the reset page with a recovery session.
export const sendPasswordResetEmail = async (email: string): Promise<void> => {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}${RESET_PASSWORD_PATH}`,
  });
  if (error) throw error;
};

// Updates the password of the currently signed-in user (normal or recovery session).
export const updatePassword = async (newPassword: string): Promise<void> => {
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
};

// Saves the user's Preferred Locale with their account; null follows the organization again.
// User metadata rather than profiles: only the user can change it, and it is display-only.
export const savePreferredLocale = async (locale: Locale | null): Promise<void> => {
  const { error } = await supabase.auth.updateUser({ data: { preferred_locale: locale } });
  if (error) throw error;
};

// Re-authenticates with the current password; returns false if it is wrong.
export const verifyCurrentPassword = async (email: string, password: string): Promise<boolean> => {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return !error;
};

// OAuth-only accounts (e.g. Google) have no password yet, so there is nothing to verify.
export const hasEmailPassword = (user: User): boolean => {
  const providers = (user.app_metadata?.providers as string[] | undefined) ?? [];
  if (providers.length > 0) return providers.includes('email');
  return user.app_metadata?.provider === 'email';
};

// Returns a validation message in the interface language, or null when the pair is valid.
export const validateNewPassword = (password: string, confirmPassword: string): string | null => {
  if (password.length < MIN_PASSWORD_LENGTH) return i18n.t('auth:passwordErrors.tooShort', { min: MIN_PASSWORD_LENGTH });
  if (password !== confirmPassword) return i18n.t('auth:passwordErrors.mismatch');
  return null;
};

// Maps Supabase auth errors to messages in the interface language.
export const getPasswordErrorMessage = (error: unknown): string => {
  const message = error instanceof Error ? error.message : '';
  if (message.includes('should be different')) return i18n.t('auth:passwordErrors.samePassword');
  if (message.includes('rate limit') || message.includes('security purposes')) return i18n.t('auth:passwordErrors.rateLimit');
  if (message.includes('weak') || message.includes('Password should')) return i18n.t('auth:passwordErrors.weak');
  if (message.includes('session')) return i18n.t('auth:passwordErrors.expired');
  return i18n.t('auth:passwordErrors.unknown');
};
