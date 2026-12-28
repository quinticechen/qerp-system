
import React from 'react';
import { useTranslation } from 'react-i18next';
import Layout from '@/components/Layout';
import { SEO } from '@/components/SEO';
import OrderManagement from '@/components/OrderManagement';

const OrderPage = () => {
  const { t } = useTranslation(['order', 'terms', 'common']);
  return (
    <>
      <SEO
        title={t('common:nav.order')}
        description={t('seo.description')}
        keywords={t('seo.keywords')}
      />
      <Layout>
        <div className="space-y-6">
          <OrderManagement />
        </div>
      </Layout>
    </>
  );
};

export default OrderPage;
