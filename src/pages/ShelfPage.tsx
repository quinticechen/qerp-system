import React from 'react';
import { useTranslation } from 'react-i18next';
import Layout from '@/components/Layout';
import { SEO } from '@/components/SEO';
import { ShelfManagement } from '@/components/inventory/ShelfManagement';

const ShelfPage = () => {
  const { t } = useTranslation(['shelf', 'terms', 'common']);
  return (
    <>
      <SEO
        title={t('common:nav.shelf')}
        description={t('seo.description')}
        keywords={t('seo.keywords')}
      />
      <Layout>
        <div className="space-y-6">
          <ShelfManagement />
        </div>
      </Layout>
    </>
  );
};

export default ShelfPage;
