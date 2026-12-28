
import React from 'react';
import { useTranslation } from 'react-i18next';
import Layout from '@/components/Layout';
import { SEO } from '@/components/SEO';
import InventoryManagement from '@/components/InventoryManagement';

const InventoryPage = () => {
  const { t } = useTranslation(['inventory', 'terms', 'common']);
  return (
    <>
      <SEO
        title={t('common:nav.inventory')}
        description={t('seo.description')}
        keywords={t('seo.keywords')}
      />
      <Layout>
        <div className="space-y-6">
          <InventoryManagement />
        </div>
      </Layout>
    </>
  );
};

export default InventoryPage;
