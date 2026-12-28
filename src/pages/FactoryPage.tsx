
import React from 'react';
import { useTranslation } from 'react-i18next';
import Layout from '@/components/Layout';
import { SEO } from '@/components/SEO';
import FactoryManagement from '@/components/FactoryManagement';

const FactoryPage = () => {
  const { t } = useTranslation(['partner', 'terms', 'common']);
  return (
    <>
      <SEO
        title={t('common:nav.factory')}
        description={t('factory.seoDescription')}
        keywords={t('factory.seoKeywords')}
      />
      <Layout>
        <div className="space-y-6">
          <FactoryManagement />
        </div>
      </Layout>
    </>
  );
};

export default FactoryPage;
