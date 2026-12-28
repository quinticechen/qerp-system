
import React from 'react';
import { useTranslation } from 'react-i18next';
import Layout from '@/components/Layout';
import { SEO } from '@/components/SEO';
import PurchaseManagement from '@/components/PurchaseManagement';

const PurchasePage = () => {
  const { t } = useTranslation(['purchase', 'terms', 'common']);
  return (
    <>
      <SEO
        title={t('common:nav.purchase')}
        description={t('seo.description')}
        keywords={t('seo.keywords')}
      />
      <Layout>
        <div className="space-y-6">
          <PurchaseManagement />
        </div>
      </Layout>
    </>
  );
};

export default PurchasePage;
