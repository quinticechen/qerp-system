import { useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useOrganizationContext } from '@/contexts/OrganizationContext';
import { LOCALE_NAMES, SUPPORTED_LOCALES, toLocale } from '@/i18n/locales';
import { savePreferredLocale } from '@/lib/authService';

// Select items cannot have an empty value
const FOLLOW_ORGANIZATION = 'organization';

/** The user's Preferred Locale; saved as soon as it is chosen, and LocaleProvider then switches the interface. */
export const PreferredLocaleField = ({ user }: { user: User }) => {
  const { t } = useTranslation('settings');
  const { currentOrganization } = useOrganizationContext();
  const [saving, setSaving] = useState(false);

  const organizationLocale = toLocale(currentOrganization?.default_locale);

  const handleChange = async (value: string) => {
    setSaving(true);
    try {
      await savePreferredLocale(toLocale(value));
    } catch (error) {
      console.error('Error saving preferred locale:', error);
      toast.error(t('preferredLocale.saveError'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-2">
      <Label htmlFor="preferred-locale">{t('preferredLocale.label')}</Label>
      <Select
        // The saved value, so a failed save shows the old choice again
        value={toLocale(user.user_metadata?.preferred_locale) ?? FOLLOW_ORGANIZATION}
        onValueChange={handleChange}
        disabled={saving}
      >
        <SelectTrigger id="preferred-locale">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={FOLLOW_ORGANIZATION}>
            {organizationLocale
              ? t('preferredLocale.followOrganization', { language: LOCALE_NAMES[organizationLocale] })
              : t('preferredLocale.followWithoutOrganization')}
          </SelectItem>
          {SUPPORTED_LOCALES.map((locale) => (
            <SelectItem key={locale} value={locale}>
              {LOCALE_NAMES[locale]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <p className="text-xs text-muted-foreground">{t('preferredLocale.hint')}</p>
    </div>
  );
};
