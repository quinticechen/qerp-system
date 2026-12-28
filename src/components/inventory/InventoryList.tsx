
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { InventoryDialog } from './InventoryDialog';
import { EnhancedTable, TableColumn } from '@/components/ui/enhanced-table';
import { useCurrentOrganization } from '@/hooks/useCurrentOrganization';
import { useOpenRecordFromUrl } from '@/hooks/useOpenRecordFromUrl';
import { useFormat } from '@/hooks/useFormat';

interface InventoryListProps {
  selectedInventoryId?: string | null;
  onInventorySelected?: (inventoryId: string | null) => void;
  // Open records without the 編輯 button (members without canEditInventory)
  readOnly?: boolean;
}

export const InventoryList: React.FC<InventoryListProps> = ({ selectedInventoryId, onInventorySelected, readOnly = false }) => {
  const { t } = useTranslation(['inventory', 'terms', 'common']);
  const { formatDate } = useFormat();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  useOpenRecordFromUrl(setSelectedId);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const { organizationId, hasOrganization } = useCurrentOrganization();

  const { data: inventories, isLoading } = useQuery({
    queryKey: ['inventories', organizationId],
    queryFn: async () => {
      if (!organizationId) {
        console.log('No organization ID available');
        return [];
      }

      console.log('Fetching inventories for organization:', organizationId);
      const { data, error } = await supabase
        .from('inventories')
        .select(`
          *,
          factories (name),
          purchase_orders (po_number),
          inventory_rolls (
            id,
            roll_number,
            quantity,
            current_quantity,
            quality,
            products_new (name, color)
          )
        `)
        .eq('organization_id', organizationId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching inventories:', error);
        throw error;
      }

      console.log('Fetched inventories:', data);
      return data;
    },
    enabled: hasOrganization
  });

  const { data: factories } = useQuery({
    queryKey: ['factories', organizationId],
    queryFn: async () => {
      if (!organizationId) return [];
      
      const { data, error } = await supabase
        .from('factories')
        .select('id, name')
        .eq('organization_id', organizationId)
        .order('name');
      
      if (error) throw error;
      return data;
    },
    enabled: hasOrganization
  });

  const getQualityBadge = (quality: string) => {
    const qualityMap = {
      A: 'bg-green-100 text-green-800 border-green-200',
      B: 'bg-blue-100 text-blue-800 border-blue-200',
      C: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      D: 'bg-orange-100 text-orange-800 border-orange-200',
      defective: 'bg-red-100 text-red-800 border-red-200'
    };
    return qualityMap[quality as keyof typeof qualityMap] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  // Derive from the query data so the dialog reflects saved edits after refetch
  const selectedInventory = inventories?.find(inv => inv.id === selectedId) ?? null;

  const handleView = (inventory: any) => {
    setSelectedId(inventory.id);
    setViewDialogOpen(true);
    onInventorySelected?.(inventory.id);
  };

  // Auto-open inventory when selectedInventoryId changes
  useEffect(() => {
    if (selectedInventoryId && inventories) {
      const inventory = inventories.find(inv => inv.id === selectedInventoryId);
      if (inventory) {
        handleView(inventory);
      }
    }
  }, [selectedInventoryId, inventories]);

  const columns: TableColumn[] = [
    {
      key: 'purchase_orders.po_number',
      title: t('terms:purchaseNumber'),
      sortable: true,
      filterable: false,
      render: (value, row) => <span className="font-medium text-gray-900">{row.purchase_orders?.po_number}</span>
    },
    {
      key: 'factories.name',
      title: t('terms:factory'),
      sortable: true,
      filterable: true,
      filterOptions: factories?.map(factory => ({
        value: factory.id,
        label: factory.name
      })) || [],
      render: (value, row) => <span className="text-gray-700">{row.factories?.name}</span>
    },
    {
      key: 'arrival_date',
      title: t('arrivalDate'),
      sortable: true,
      filterable: false,
      render: (value) => (
        <span className="text-gray-700">
          {formatDate(value)}
        </span>
      )
    },
    {
      key: 'total_quantity',
      title: t('totalWeight'),
      sortable: true,
      filterable: false,
      render: (value, row) => {
        const totalQuantity = row.inventory_rolls?.reduce(
          (sum: number, roll: any) => sum + roll.quantity, 
          0
        ) || 0;
        return <span className="text-gray-700">{t('terms:kg', { amount: totalQuantity.toFixed(2) })}</span>;
      }
    },
    {
      key: 'total_rolls',
      title: t('terms:totalRolls'),
      sortable: true,
      filterable: false,
      render: (value, row) => <span className="text-gray-700">{row.inventory_rolls?.length || 0}</span>
    },
    {
      key: 'quality_distribution',
      title: t('list.qualityBreakdown'),
      sortable: false,
      filterable: false,
      render: (value, row) => {
        const qualityCount = row.inventory_rolls?.reduce((acc: any, roll: any) => {
          acc[roll.quality] = (acc[roll.quality] || 0) + 1;
          return acc;
        }, {}) || {};
        
        return (
          <div className="flex flex-wrap gap-1">
            {Object.entries(qualityCount).map(([quality, count]) => (
              <Badge key={quality} variant="outline" className={`text-xs ${getQualityBadge(quality)}`}>
                {quality}: {count as number}
              </Badge>
            ))}
          </div>
        );
      }
    },
    {
      key: 'note',
      title: t('terms:note'),
      sortable: false,
      filterable: false,
      render: (value) => <span className="text-gray-700">{value || '-'}</span>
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

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-gray-900">{t('list.title')}</CardTitle>
        </CardHeader>
        <CardContent>
          <EnhancedTable
            columns={columns}
            data={inventories || []}
            loading={isLoading}
            searchPlaceholder={t('list.search')}
            emptyMessage={t('list.empty')}
            onRowClick={handleView}
          />
        </CardContent>
      </Card>

      {/* 對話框 */}
      {selectedInventory && (
        <InventoryDialog
          open={viewDialogOpen}
          onOpenChange={(isOpen) => {
            setViewDialogOpen(isOpen);
            // Clear the auto-open selection so a refetch after editing doesn't reopen the dialog
            if (!isOpen) onInventorySelected?.(null);
          }}
          inventory={selectedInventory}
          canEdit={!readOnly}
        />
      )}
    </div>
  );
};
