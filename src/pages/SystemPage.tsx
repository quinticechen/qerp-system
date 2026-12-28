
import React from 'react';
import { useTranslation } from 'react-i18next';
import Layout from '@/components/Layout';
import { SEO } from '@/components/SEO';
import SystemSettings from '@/components/SystemSettings';

const SystemPage = () => {
  const { t } = useTranslation(['organization', 'terms', 'common']);
  return (
    <>
      <SEO
        title={t('common:nav.system')}
        description={t('settings.seoDescription')}
        keywords={t('settings.seoKeywords')}
      />
      <Layout>
        <div className="space-y-6">
          <SystemSettings />
        </div>
      </Layout>
    </>
  );
};

export default SystemPage;
