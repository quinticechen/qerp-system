
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Package, TrendingDown, TrendingUp } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useCurrentOrganization } from '@/hooks/useCurrentOrganization';
import { EnhancedTable, TableColumn } from '@/components/ui/enhanced-table';
import { StockBadge } from './StockBadge';
import { ProductRollsDialog, ProductRollsTarget } from './ProductRollsDialog';
import { qualityLabel } from '@/lib/fabricQuality';

interface InventorySummaryItem {
  product_id: string;
  product_name: string;
  color: string | null;
  color_code: string | null;
  stock_thresholds: number | null;
  product_status: 'Available' | 'Unavailable';
  total_stock: number;
  total_rolls: number;
  a_grade_stock: number;
  b_grade_stock: number;
  c_grade_stock: number;
  d_grade_stock: number;
  defective_stock: number;
  a_grade_rolls: number;
  b_grade_rolls: number;
  c_grade_rolls: number;
  d_grade_rolls: number;
  defective_rolls: number;
  a_grade_details: string[] | null;
  b_grade_details: string[] | null;
  c_grade_details: string[] | null;
  d_grade_details: string[] | null;
  defective_details: string[] | null;
  pending_in_quantity: number;
  pending_out_quantity: number;
}

interface EnhancedInventorySummaryProps {
  // Show the data without edit buttons (members without canEditInventory)
  readOnly?: boolean;
}

export const EnhancedInventorySummary = ({ readOnly = false }: EnhancedInventorySummaryProps) => {
  const { t } = useTranslation(['inventory', 'terms', 'common']);
  const { organizationId, hasOrganization } = useCurrentOrganization();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<ProductRollsTarget | null>(null);

  const { data: inventoryData = [], isLoading } = useQuery({
    queryKey: ['inventory-summary-enhanced', organizationId],
    queryFn: async (): Promise<InventorySummaryItem[]> => {
      if (!organizationId) return [];

      console.log('Fetching inventory for organization:', organizationId);

      // First, get all products for this organization to filter the inventory
      const { data: orgProducts, error: productsError } = await supabase
        .from('products_new')
        .select('id')
        .eq('organization_id', organizationId);

      if (productsError) {
        console.error('Error fetching organization products:', productsError);
        throw productsError;
      }

      if (!orgProducts || orgProducts.length === 0) {
        console.log('No products found for organization');
        return [];
      }

      const productIds = orgProducts.map(p => p.id);

      // Then fetch inventory summary for these products
      const { data, error } = await supabase
        .from('inventory_summary_enhanced')
        .select('*')
        .in('product_id', productIds);
      
      if (error) {
        console.error('Error fetching inventory:', error);
        throw error;
      }
      
      console.log('Raw inventory data:', data);
      
      // Transform data to match our interface
      const transformedData: InventorySummaryItem[] = (data || []).map((item: any) => ({
        product_id: item.product_id || '',
        product_name: item.product_name || t('terms:unknownProduct'),
        color: item.color,
        color_code: item.color_code,
        stock_thresholds: item.stock_thresholds,
        product_status: item.product_status || 'Available',
        total_stock: Number(item.total_stock || 0),
        total_rolls: Number(item.total_rolls || 0),
        a_grade_stock: Number(item.a_grade_stock || 0),
        b_grade_stock: Number(item.b_grade_stock || 0),
        c_grade_stock: Number(item.c_grade_stock || 0),
        d_grade_stock: Number(item.d_grade_stock || 0),
        defective_stock: Number(item.defective_stock || 0),
        a_grade_rolls: Number(item.a_grade_rolls || 0),
        b_grade_rolls: Number(item.b_grade_rolls || 0),
        c_grade_rolls: Number(item.c_grade_rolls || 0),
        d_grade_rolls: Number(item.d_grade_rolls || 0),
        defective_rolls: Number(item.defective_rolls || 0),
        a_grade_details: item.a_grade_details,
        b_grade_details: item.b_grade_details,
        c_grade_details: item.c_grade_details,
        d_grade_details: item.d_grade_details,
        defective_details: item.defective_details,
        pending_in_quantity: Number(item.pending_in_quantity || 0),
        pending_out_quantity: Number(item.pending_out_quantity || 0),
      }));

      console.log('Transformed inventory data:', transformedData);
      return transformedData;
    },
    enabled: hasOrganization
  });

  const formatRollDetails = (details: string[] | null) => {
    if (!details || details.length === 0) return '0 kg';
    
    const values = details.map(d => parseFloat(d));
    return values.join(' + ') + ' = ' + values.reduce((sum, val) => sum + val, 0).toFixed(2) + ' kg';
  };

  const formatDetailsArray = (details: string[] | null, gradeName: string, rolls: number) => {
    if (!details || details.length === 0) return t('summary.noRolls', { grade: gradeName });
    
    const values = details.map(d => parseFloat(d));
    const total = values.reduce((sum, val) => sum + val, 0);
    const calculation = values.join(' + ');
    
    return t('summary.rollWeights', { grade: gradeName, count: rolls, weights: calculation, total: total.toFixed(2) });
  };

  const getTotalStock = () => {
    return inventoryData.reduce((sum, item) => sum + item.total_stock, 0);
  };

  const getTotalRolls = () => {
    return inventoryData.reduce((sum, item) => sum + item.total_rolls, 0);
  };

  const getTotalPendingIn = () => {
    return inventoryData.reduce((sum, item) => sum + item.pending_in_quantity, 0);
  };

  const getTotalPendingOut = () => {
    return inventoryData.reduce((sum, item) => sum + item.pending_out_quantity, 0);
  };

  const search = (term: string) => {
    setSearchTerm(term);
  };

  const filteredData = inventoryData.filter(item =>
    !searchTerm || 
    item.product_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (item.color && item.color.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const columns: TableColumn[] = [
    {
      key: 'product_name',
      title: t('terms:productName'),
      sortable: true,
      filterable: false,
      render: (value) => <span className="font-medium">{value}</span>
    },
    {
      key: 'color',
      title: t('terms:color'),
      sortable: true,
      filterable: false,
      render: (value) => value || t('summary.none')
    },
    {
      key: 'color_code',
      title: t('terms:colorCode'),
      sortable: false,
      filterable: false,
      render: (value) => value ? (
        <span className="text-sm">{value}</span>
      ) : t('summary.none')
    },
    {
      key: 'total_stock',
      title: t('summary.totalStock'),
      sortable: true,
      filterable: false,
      render: (value, row) => (
        <StockBadge 
          currentStock={value} 
          threshold={row.stock_thresholds} 
          type="stock" 
        />
      )
    },
    {
      key: 'total_rolls',
      title: t('terms:totalRolls'),
      sortable: true,
      filterable: false,
      render: (value, row) => (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="cursor-help hover:underline">{value}</span>
            </TooltipTrigger>
            <TooltipContent>
              <div className="text-sm">
                <div>{formatDetailsArray(row.a_grade_details, qualityLabel('A'), row.a_grade_rolls)}</div>
                <div>{formatDetailsArray(row.b_grade_details, qualityLabel('B'), row.b_grade_rolls)}</div>
                <div>{formatDetailsArray(row.c_grade_details, qualityLabel('C'), row.c_grade_rolls)}</div>
                <div>{formatDetailsArray(row.d_grade_details, qualityLabel('D'), row.d_grade_rolls)}</div>
                <div>{formatDetailsArray(row.defective_details, t('summary.defective'), row.defective_rolls)}</div>
              </div>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )
    },
    {
      key: 'a_grade_stock',
      title: qualityLabel('A'),
      sortable: true,
      filterable: false,
      render: (value, row) => (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="cursor-help hover:underline">{value.toFixed(2)} KG</span>
            </TooltipTrigger>
            <TooltipContent>
              <div className="text-sm">{formatRollDetails(row.a_grade_details)}</div>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )
    },
    {
      key: 'b_grade_stock',
      title: qualityLabel('B'),
      sortable: true,
      filterable: false,
      render: (value, row) => (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="cursor-help hover:underline">{value.toFixed(2)} KG</span>
            </TooltipTrigger>
            <TooltipContent>
              <div className="text-sm">{formatRollDetails(row.b_grade_details)}</div>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )
    },
    {
      key: 'c_grade_stock',
      title: qualityLabel('C'),
      sortable: true,
      filterable: false,
      render: (value, row) => (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="cursor-help hover:underline">{value.toFixed(2)} KG</span>
            </TooltipTrigger>
            <TooltipContent>
              <div className="text-sm">{formatRollDetails(row.c_grade_details)}</div>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )
    },
    {
      key: 'd_grade_stock',
      title: qualityLabel('D'),
      sortable: true,
      filterable: false,
      render: (value, row) => (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="cursor-help hover:underline">{value.toFixed(2)} KG</span>
            </TooltipTrigger>
            <TooltipContent>
              <div className="text-sm">{formatRollDetails(row.d_grade_details)}</div>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )
    },
    {
      key: 'defective_stock',
      title: t('summary.defective'),
      sortable: true,
      filterable: false,
      render: (value, row) => (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="cursor-help hover:underline">{value.toFixed(2)} KG</span>
            </TooltipTrigger>
            <TooltipContent>
              <div className="text-sm">{formatRollDetails(row.defective_details)}</div>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )
    },
    {
      key: 'pending_in_quantity',
      title: t('terms:pendingReceiving'),
      sortable: true,
      filterable: false,
      render: (value) => <StockBadge currentStock={value} type="pending-in" />
    },
    {
      key: 'pending_out_quantity',
      title: t('terms:pendingShipping'),
      sortable: true,
      filterable: false,
      render: (value) => <StockBadge currentStock={value} type="pending-out" />
    }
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
        <CardHeader>
          <CardTitle>{t('tabs.summary')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center py-8">
            <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* 統計卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <Package className="h-8 w-8 text-blue-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">{t('summary.totalWeight')}</p>
                <p className="text-2xl font-bold text-gray-900">{getTotalStock().toFixed(2)} KG</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <TrendingUp className="h-8 w-8 text-green-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">{t('summary.totalRolls')}</p>
                <p className="text-2xl font-bold text-gray-900">{getTotalRolls()}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <TrendingUp className="h-8 w-8 text-orange-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">{t('terms:pendingReceiving')}</p>
                <p className="text-2xl font-bold text-orange-600">{getTotalPendingIn().toFixed(2)} KG</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <TrendingDown className="h-8 w-8 text-blue-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">{t('terms:pendingShipping')}</p>
                <p className="text-2xl font-bold text-blue-600">{getTotalPendingOut().toFixed(2)} KG</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 詳細庫存表格 */}
      <Card>
        <CardHeader>
          <CardTitle>{t('summary.title')}</CardTitle>
          <CardDescription>
            {t('summary.description')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <EnhancedTable
            columns={columns}
            data={filteredData}
            loading={isLoading}
            searchTerm={searchTerm}
            onSearch={search}
            searchPlaceholder={t('summary.search')}
            emptyMessage={t('summary.empty')}
            onRowClick={(row: InventorySummaryItem) =>
              setSelectedProduct({ productId: row.product_id, productName: row.product_name, color: row.color })
            }
          />
        </CardContent>
      </Card>

      <ProductRollsDialog
        product={selectedProduct}
        organizationId={organizationId}
        onOpenChange={(isOpen) => !isOpen && setSelectedProduct(null)}
        readOnly={readOnly}
      />
    </div>
  );
};
