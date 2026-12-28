import React, { useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { useTranslation } from 'react-i18next';
import { useOrganizationContext } from '@/contexts/OrganizationContext';
import { useAuth } from '@/hooks/useAuth';
import { MULTI_LANGUAGE_ENABLED } from '@/lib/appEnvironment';
import { applyLocale } from '.';
import { readDeviceLocale, saveDeviceLocale } from './deviceLocale';
import { resolveLocale, toLocale } from './locales';

/** Keeps the Interface Locale in step with the user's preference and the current organization. */
export const LocaleProvider = ({ children }: { children: React.ReactNode }) => {
  const { user, loading: authLoading } = useAuth();
  const { currentOrganization, loading: organizationLoading } = useOrganizationContext();
  const { i18n } = useTranslation();

  const preferredLocale = toLocale(user?.user_metadata?.preferred_locale);
  // Keep the current language until the setting that decides is known
  const waiting = authLoading || (!!user && !preferredLocale && organizationLoading);
  const target = waiting
    ? null
    : resolveLocale({
        enabled: MULTI_LANGUAGE_ENABLED,
        signedIn: !!user,
        preferredLocale,
        organizationLocale: currentOrganization?.default_locale,
        deviceLocale: readDeviceLocale(),
        browserLanguages: navigator.languages,
      });

  useEffect(() => {
    if (!target) return;
    applyLocale(target)
      .then(() => {
        if (MULTI_LANGUAGE_ENABLED) saveDeviceLocale(target);
      })
      // The texts could not be downloaded: stay in the current language
      .catch((error: unknown) => console.error('Error loading language:', error));
  }, [target]);

  return (
    <>
      <Helmet>
        <html lang={i18n.language} />
      </Helmet>
      {children}
    </>
  );
};
