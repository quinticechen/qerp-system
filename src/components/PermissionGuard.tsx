
import React from 'react';
import { useTranslation } from 'react-i18next';
import { usePermissions, Permission } from '@/hooks/usePermissions';

interface PermissionGuardProps {
  permission: keyof Permission;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export const PermissionGuard: React.FC<PermissionGuardProps> = ({
  permission,
  children,
  fallback = null,
}) => {
  const { t } = useTranslation();
  const { hasPermission, loading } = usePermissions();

  if (loading) {
    return <div className="text-center py-4 text-gray-500">{t('loading')}</div>;
  }

  if (!hasPermission(permission)) {
    return fallback ? (
      <>{fallback}</>
    ) : (
      <div className="text-center py-8">
        <h3 className="text-lg font-semibold text-gray-700 mb-2">{t('permissionDenied.title')}</h3>
        <p className="text-gray-500">{t('permissionDenied.description')}</p>
      </div>
    );
  }

  return <>{children}</>;
};
