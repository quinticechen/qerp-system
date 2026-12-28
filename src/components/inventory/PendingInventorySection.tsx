
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { EnhancedTable, TableColumn } from '@/components/ui/enhanced-table';
import { StockBadge } from './StockBadge';
import { useCurrentOrganization } from '@/hooks/useCurrentOrganization';
import { useFormat } from '@/hooks/useFormat';

interface PendingInventoryItem {
  product_name: string;
  color: string | null;
  color_code: string | null;
  total_pending: number;
  po_number: string;
  factory_name: string;
  expected_arrival_date: string | null;
}

export const PendingInventorySection: React.FC = () => {
  const { t } = useTranslation(['inventory', 'terms', 'common']);
  const { formatDate } = useFormat();
  const { organizationId, hasOrganization } = useCurrentOrganization();

  const { data: pendingInventory, isLoading } = useQuery({
    queryKey: ['pending-inventory', organizationId],
    queryFn: async () => {
      if (!organizationId) return [];

      const { data, error } = await supabase
        .from('purchase_order_items')
        .select(`
          ordered_quantity,
          received_quantity,
          products_new (name, color, color_code),
          purchase_orders!inner (
            po_number,
            expected_arrival_date,
            organization_id,
            factories (name)
          )
        `)
        .eq('purchase_orders.organization_id', organizationId)
        .neq('purchase_orders.status', 'cancelled')
        .in('status', ['pending', 'confirmed', 'partial_received']);
      
      if (error) throw error;

      // 處理資料，計算待入庫數量
      const processedData = data.map(item => ({
        product_name: item.products_new?.name || '',
        color: item.products_new?.color || null,
        color_code: item.products_new?.color_code || null,
        total_pending: item.ordered_quantity - (item.received_quantity || 0),
        po_number: item.purchase_orders?.po_number || '',
        factory_name: item.purchase_orders?.factories?.name || '',
        expected_arrival_date: item.purchase_orders?.expected_arrival_date || null
      })).filter(item => item.total_pending > 0);

      return processedData as PendingInventoryItem[];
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
      title: t('pending.quantity'),
      sortable: true,
      filterable: false,
      render: (value) => <StockBadge currentStock={value} type="pending-in" />
    },
    {
      key: 'po_number',
      title: t('terms:purchaseNumber'),
      sortable: true,
      filterable: false,
      render: (value) => <span className="text-gray-700">{value}</span>
    },
    {
      key: 'factory_name',
      title: t('terms:factory'),
      sortable: true,
      filterable: false,
      render: (value) => <span className="text-gray-700">{value}</span>
    },
    {
      key: 'expected_arrival_date',
      title: t('terms:expectedArrival'),
      sortable: true,
      filterable: false,
      render: (value) => (
        <span className="text-gray-700">
          {value ? formatDate(value) : t('terms:notSet')}
        </span>
      )
    }
  ];

  if (!hasOrganization) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-gray-900">{t('terms:pendingReceiving')}</CardTitle>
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
          <CardTitle className="text-gray-900">{t('terms:pendingReceiving')}</CardTitle>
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
        <CardTitle className="text-gray-900">{t('terms:pendingReceiving')}</CardTitle>
        <p className="text-sm text-gray-600">{t('pending.description')}</p>
      </CardHeader>
      <CardContent>
        <EnhancedTable
          columns={columns}
          data={pendingInventory || []}
          loading={isLoading}
          searchPlaceholder={t('pending.search')}
          emptyMessage={t('pending.empty')}
        />
      </CardContent>
    </Card>
  );
};
