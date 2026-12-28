
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { OrderDialog } from './OrderDialog';
import { EnhancedTable, TableColumn } from '@/components/ui/enhanced-table';
import { useCurrentOrganization } from '@/hooks/useCurrentOrganization';
import { usePermissions } from '@/hooks/usePermissions';
import { useOpenRecordFromUrl } from '@/hooks/useOpenRecordFromUrl';
import { statusLabel, statusOptions } from '@/lib/statusLabels';
import { useFormat } from '@/hooks/useFormat';

export const OrderList = () => {
  const { t } = useTranslation(['order', 'terms', 'common']);
  const { formatDate } = useFormat();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  useOpenRecordFromUrl(setSelectedId);
  const { hasPermission } = usePermissions();
  const canEdit = hasPermission('canEditOrders');
  const { organizationId, hasOrganization } = useCurrentOrganization();

  const { data: orders, isLoading } = useQuery({
    queryKey: ['orders', organizationId],
    queryFn: async () => {
      if (!organizationId) {
        console.log('No organization ID available');
        return [];
      }

      console.log('Fetching orders for organization:', organizationId);
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          customers (name),
          order_products (
            id,
            quantity,
            unit_price,
            products_new (name, color)
          )
        `)
        .eq('organization_id', organizationId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching orders:', error);
        throw error;
      }

      console.log('Fetched orders:', data);
      return data;
    },
    enabled: hasOrganization
  });

  const handleEdit = (order: { id: string }) => setSelectedId(order.id);

  const getStatusBadge = (status: string) => {
    const statusMap = {
      'pending': 'bg-yellow-100 text-yellow-800 border-yellow-200',
      'confirmed': 'bg-blue-100 text-blue-800 border-blue-200',
      'in_production': 'bg-purple-100 text-purple-800 border-purple-200',
      'factory_ordered': 'bg-indigo-100 text-indigo-800 border-indigo-200',
      'completed': 'bg-green-100 text-green-800 border-green-200',
      'cancelled': 'bg-red-100 text-red-800 border-red-200'
    };
    return statusMap[status as keyof typeof statusMap] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  const columns: TableColumn[] = [
    {
      key: 'order_number',
      title: t('terms:orderNumber'),
      sortable: true,
      filterable: false,
      render: (value) => <span className="font-medium text-gray-900">{value}</span>
    },
    {
      key: 'customers.name',
      title: t('terms:customer'),
      sortable: true,
      filterable: false,
      render: (value, row) => <span className="text-gray-700">{row.customers?.name}</span>
    },
    {
      key: 'status',
      title: t('terms:status'),
      sortable: true,
      filterable: true,
      filterOptions: statusOptions('order'),
      render: (value) => (
        <Badge variant="outline" className={getStatusBadge(value)}>
          {statusLabel('order', value)}
        </Badge>
      )
    },
    {
      key: 'payment_status',
      title: t('paymentStatus'),
      sortable: true,
      filterable: false,
      render: (value) => <span className="text-gray-700">{statusLabel('payment', value)}</span>
    },
    {
      key: 'shipping_status',
      title: t('shippingStatus'),
      sortable: true,
      filterable: false,
      render: (value) => <span className="text-gray-700">{statusLabel('orderShipping', value)}</span>
    },
    {
      key: 'created_at',
      title: t('terms:createdAt'),
      sortable: true,
      filterable: false,
      render: (value) => (
        <span className="text-gray-700">
          {formatDate(value)}
        </span>
      )
    },
    {
      key: 'note',
      title: t('terms:note'),
      sortable: false,
      filterable: false,
      render: (value) => <span className="block max-w-xs truncate text-gray-700" title={value || undefined}>{value || '-'}</span>
    },
  ];

  if (!hasOrganization) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-gray-700">{t('terms:selectOrganization')}</div>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-gray-700">{t('common:loading')}</div>
        </CardContent>
      </Card>
    );
  }

  const selectedOrder = (orders ?? []).find((order) => order.id === selectedId) ?? null;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-gray-900">{t('list.title')}</CardTitle>
        </CardHeader>
        <CardContent>
          <EnhancedTable
            columns={columns}
            data={orders || []}
            loading={isLoading}
            searchPlaceholder={t('list.search')}
            emptyMessage={t('list.empty')}
            onRowClick={handleEdit}
          />
        </CardContent>
      </Card>

      {selectedOrder && (
        <OrderDialog
          open
          onOpenChange={(open) => !open && setSelectedId(null)}
          order={selectedOrder}
          canEdit={canEdit}
        />
      )}
    </div>
  );
};
