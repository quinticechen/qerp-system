
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { EnhancedTable, TableColumn } from '@/components/ui/enhanced-table';
import { StockBadge } from './StockBadge';
import { useCurrentOrganization } from '@/hooks/useCurrentOrganization';

interface PendingShippingItem {
  product_name: string;
  color: string | null;
  color_code: string | null;
  total_pending: number;
  order_number: string;
  customer_name: string;
}

export const PendingShippingSection: React.FC = () => {
  const { t } = useTranslation(['inventory', 'terms', 'common']);
  const { organizationId, hasOrganization } = useCurrentOrganization();

  const { data: pendingShipping, isLoading } = useQuery({
    queryKey: ['pending-shipping', organizationId],
    queryFn: async () => {
      if (!organizationId) return [];

      const { data, error } = await supabase
        .from('order_products')
        .select(`
          quantity,
          shipped_quantity,
          products_new (name, color, color_code),
          orders!inner (
            order_number,
            organization_id,
            customers (name)
          )
        `)
        .eq('orders.organization_id', organizationId)
        .in('status', ['pending', 'partial_shipped']);
      
      if (error) throw error;

      // 處理資料，計算待出貨數量
      const processedData = data.map(item => ({
        product_name: item.products_new?.name || '',
        color: item.products_new?.color || null,
        color_code: item.products_new?.color_code || null,
        total_pending: item.quantity - (item.shipped_quantity || 0),
        order_number: item.orders?.order_number || '',
        customer_name: item.orders?.customers?.name || ''
      })).filter(item => item.total_pending > 0);

      return processedData as PendingShippingItem[];
    },
    enabled: hasOrganization
  });

  const columns: TableColumn[] = [
    {
      key: 'product_name',
      title: t('terms:productName'),
      sortable: true,
      filterable: false,
      render: (value) => <span className="font-medium text-gray-900">{value}</span>
    },
    {
      key: 'color',
      title: t('terms:color'),
      sortable: true,
      filterable: false,
      render: (value) => <span className="text-gray-700">{value || '-'}</span>
    },
    {
      key: 'color_code',
      title: t('terms:colorCode'),
      sortable: false,
      filterable: false,
      render: (value) => value ? (
        <span className="text-sm text-gray-900">{value}</span>
      ) : (
        <span className="text-gray-500">-</span>
      )
    },
    {
      key: 'total_pending',
      title: t('pendingShipping.quantity'),
      sortable: true,
      filterable: false,
      render: (value) => <StockBadge currentStock={value} type="pending-out" />
    },
    {
      key: 'order_number',
      title: t('terms:orderNumber'),
      sortable: true,
      filterable: false,
      render: (value) => <span className="text-gray-700">{value}</span>
    },
    {
      key: 'customer_name',
      title: t('terms:customer'),
      sortable: true,
      filterable: false,
      render: (value) => <span className="text-gray-700">{value}</span>
    }
  ];

  if (!hasOrganization) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-gray-900">{t('terms:pendingShipping')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4 text-gray-500">{t('terms:selectOrganization')}</div>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-gray-900">{t('terms:pendingShipping')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4 text-gray-500">{t('common:loading')}</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-gray-900">{t('terms:pendingShipping')}</CardTitle>
        <p className="text-sm text-gray-600">{t('pendingShipping.description')}</p>
      </CardHeader>
      <CardContent>
        <EnhancedTable
          columns={columns}
          data={pendingShipping || []}
          loading={isLoading}
          searchPlaceholder={t('pendingShipping.search')}
          emptyMessage={t('pendingShipping.empty')}
        />
      </CardContent>
    </Card>
  );
};
