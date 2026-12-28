
import React from 'react';
import { useTranslation } from 'react-i18next';
import Layout from '@/components/Layout';
import { SEO } from '@/components/SEO';
import CustomerManagement from '@/components/CustomerManagement';

const CustomerPage = () => {
  const { t } = useTranslation(['partner', 'terms', 'common']);
  return (
    <>
      <SEO
        title={t('common:nav.customer')}
        description={t('customer.seoDescription')}
        keywords={t('customer.seoKeywords')}
      />
      <Layout>
        <div className="space-y-6">
          <CustomerManagement />
        </div>
      </Layout>
    </>
  );
};

export default CustomerPage;
