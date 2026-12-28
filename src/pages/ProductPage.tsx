
import React from 'react';
import { useTranslation } from 'react-i18next';
import Layout from '@/components/Layout';
import { SEO } from '@/components/SEO';
import ProductManagement from '@/components/ProductManagement';

const ProductPage = () => {
  const { t } = useTranslation(['product', 'terms', 'common']);
  return (
    <>
      <SEO
        title={t('common:nav.product')}
        description={t('seo.description')}
        keywords={t('seo.keywords')}
      />
      <Layout>
        <div className="space-y-6">
          <ProductManagement />
        </div>
      </Layout>
    </>
  );
};

export default ProductPage;
