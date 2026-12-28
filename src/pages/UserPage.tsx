
import React from 'react';
import { useTranslation } from 'react-i18next';
import Layout from '@/components/Layout';
import { SEO } from '@/components/SEO';
import { UserManagement } from '@/components/user/UserManagement';
import { PermissionGuard } from '@/components/PermissionGuard';

const UserPage = () => {
  const { t } = useTranslation('user');
  return (
    <>
      <SEO
        title={t('title')}
        description={t('seo.description')}
        keywords={t('seo.keywords')}
      />
      <Layout>
        <PermissionGuard permission="canViewUsers">
          <div className="space-y-6">
            <UserManagement />
          </div>
        </PermissionGuard>
      </Layout>
    </>
  );
};

export default UserPage;
