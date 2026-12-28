
import React from 'react';
import { useTranslation } from 'react-i18next';
import Layout from '@/components/Layout';
import { SEO } from '@/components/SEO';
import ShippingManagement from '@/components/ShippingManagement';

const ShippingPage = () => {
  const { t } = useTranslation(['shipping', 'terms', 'common']);
  return (
    <>
      <SEO
        title={t('common:nav.shipping')}
        description={t('seo.description')}
        keywords={t('seo.keywords')}
      />
      <Layout>
        <div className="space-y-6">
          <ShippingManagement />
        </div>
      </Layout>
    </>
  );
};

export default ShippingPage;
