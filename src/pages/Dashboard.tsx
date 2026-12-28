
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Layout from '@/components/Layout';
import { SEO } from '@/components/SEO';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Package, 
  Users, 
  ShoppingCart, 
  Truck, 
  TrendingUp, 
  AlertTriangle,
  Plus,
  Eye,
  Edit
} from 'lucide-react';
import { useCurrentOrganization } from '@/hooks/useCurrentOrganization';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { CreateProductDialog } from '@/components/product/CreateProductDialog';
import { CreateCustomerDialog } from '@/components/common/CreateCustomerDialog';
import { CreatePurchaseDialog } from '@/components/purchase/CreatePurchaseDialog';
import { CreateShippingDialog } from '@/components/shipping/CreateShippingDialog';
import { useNavigate } from 'react-router-dom';
import { usePermissions } from '@/hooks/usePermissions';
import { UnfinishedFeature } from '@/components/common/UnfinishedFeature';
import type { PermissionKey } from '@/lib/permissionLabels';
import type { LucideIcon } from 'lucide-react';
import { statusLabel } from '@/lib/statusLabels';
import { useFormat } from '@/hooks/useFormat';

interface QuickAction {
  permission: PermissionKey;
  label: string;
  icon: LucideIcon;
  onClick: () => void;
}

const Dashboard = () => {
  const { t } = useTranslation(['dashboard', 'terms', 'common']);
  const { formatDate } = useFormat();
  const { organization, organizationId, hasOrganization } = useCurrentOrganization();
  const navigate = useNavigate();
  const [createProductOpen, setCreateProductOpen] = useState(false);
  const [createCustomerOpen, setCreateCustomerOpen] = useState(false);
  const [createPurchaseOpen, setCreatePurchaseOpen] = useState(false);
  const [createShippingOpen, setCreateShippingOpen] = useState(false);
  const { hasPermission } = usePermissions();

  // Shortcuts only for what the member's role may create
  const allQuickActions: QuickAction[] = [
    { permission: 'canCreateProducts', label: t('terms:newProduct'), icon: Package, onClick: () => setCreateProductOpen(true) },
    { permission: 'canCreateCustomers', label: t('terms:newCustomer'), icon: Users, onClick: () => setCreateCustomerOpen(true) },
    { permission: 'canCreatePurchases', label: t('createPurchase'), icon: ShoppingCart, onClick: () => setCreatePurchaseOpen(true) },
    { permission: 'canCreateShipping', label: t('arrangeShipping'), icon: Truck, onClick: () => setCreateShippingOpen(true) },
  ];
  const quickActions = allQuickActions.filter((action) => hasPermission(action.permission));

  // 獲取組織統計資料
  const { data: stats } = useQuery({
    queryKey: ['dashboard-stats', organizationId],
    queryFn: async () => {
      if (!organizationId) return null;

      // 獲取訂單統計
      const { data: orders } = await supabase
        .from('orders')
        .select('id, status, shipping_status')
        .eq('organization_id', organizationId);

      // 獲取產品統計
      const { data: products } = await supabase
        .from('products_new')
        .select('id')
        .eq('organization_id', organizationId);

      // 獲取客戶統計
      const { data: customers } = await supabase
        .from('customers')
        .select('id')
        .eq('organization_id', organizationId);

      // 獲取待出貨訂單（修正邏輯）
      const { data: pendingShipments } = await supabase
        .from('orders')
        .select('id')
        .eq('organization_id', organizationId)
        .in('shipping_status', ['not_started', 'partial_shipped']);

      return {
        totalOrders: orders?.length || 0,
        totalProducts: products?.length || 0,
        totalCustomers: customers?.length || 0,
        pendingShipments: pendingShipments?.length || 0
      };
    },
    enabled: hasOrganization
  });

  // 獲取最近訂單
  const { data: recentOrders } = useQuery({
    queryKey: ['recent-orders', organizationId],
    queryFn: async () => {
      if (!organizationId) return [];

      const { data } = await supabase
        .from('orders')
        .select(`
          id,
          order_number,
          status,
          created_at,
          customers (name)
        `)
        .eq('organization_id', organizationId)
        .order('created_at', { ascending: false })
        .limit(4);

      return data || [];
    },
    enabled: hasOrganization
  });

  const statsData = [
    { title: t('totalOrders'), value: stats?.totalOrders || 0, change: '+12%', icon: ShoppingCart, color: 'text-blue-600' },
    { title: t('stockedProducts'), value: stats?.totalProducts || 0, change: '+5%', icon: Package, color: 'text-green-600' },
    { title: t('activeCustomers'), value: stats?.totalCustomers || 0, change: '+8%', icon: Users, color: 'text-purple-600' },
    { title: t('terms:pendingShipping'), value: stats?.pendingShipments || 0, change: '-3%', icon: Truck, color: 'text-orange-600' }
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'confirmed': return 'bg-blue-100 text-blue-800';
      case 'shipped': return 'bg-green-100 text-green-800';
      case 'completed': return 'bg-emerald-100 text-emerald-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      case 'factory_ordered': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const handleProductCreated = () => {
    setCreateProductOpen(false);
    navigate('/product');
  };

  const handleCustomerCreated = () => {
    setCreateCustomerOpen(false);
    navigate('/customer');
  };

  const handlePurchaseCreated = () => {
    setCreatePurchaseOpen(false);
    navigate('/purchase');
  };

  const handleShippingCreated = () => {
    setCreateShippingOpen(false);
    navigate('/shipping');
  };

  if (!hasOrganization) {
    return (
      <Layout>
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-bold text-slate-800">{t('title')}</h2>
          </div>
          <Card>
            <CardContent className="p-6">
              <div className="text-center text-gray-700">{t('terms:selectOrganization')}</div>
            </CardContent>
          </Card>
        </div>
      </Layout>
    );
  }

  return (
    <>
      <SEO
        title={t('title')}
        description={t('seo.description')}
        keywords={t('seo.keywords')}
      />
      <Layout>
        <div className="space-y-6">

          {hasOrganization ? (
            <>
              {/* 統計卡片 */}
              <section>
                <h2 className="text-xl font-semibold text-slate-800 mb-4">{t('statistics')}</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {statsData.map((stat, index) => (
                    <Card key={index} className="hover:shadow-lg transition-shadow">
                      <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="text-sm text-slate-600 mb-1">{stat.title}</h3>
                            <p className="text-2xl font-bold text-slate-800">{stat.value}</p>
                            {/* The month-over-month change is a fixed placeholder, not computed yet */}
                            <UnfinishedFeature variant="inline">
                              <span className={`text-sm ${stat.change.startsWith('+') ? 'text-green-600' : 'text-red-600'}`}>
                                {t('comparedToLastMonth', { change: stat.change })}
                              </span>
                            </UnfinishedFeature>
                          </div>
                          <div className={`p-3 rounded-full bg-slate-50 ${stat.color}`}>
                            <stat.icon size={24} />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </section>

              {/* 最近訂單和快速操作 */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <section>
                  <Card>
                    <div className="p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-semibold">{t('recentOrders')}</h2>
                        <Button variant="outline" onClick={() => navigate('/order')} size="icon" aria-label={t('viewAll')} title={t('viewAll')}>
                          <Eye className="" />
                        </Button>
                      </div>
                      <h3 className="text-sm text-slate-600 mb-4">{t('recentOrdersHint')}</h3>
                      <div className="space-y-4">
                        {recentOrders?.map((order) => (
                          <div key={order.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                            <div>
                              <p className="font-medium text-slate-800">{order.order_number}</p>
                              <p className="text-sm text-slate-600">{order.customers?.name}</p>
                            </div>
                            <div className="text-right">
                              <Badge className={getStatusColor(order.status)}>
                                {statusLabel('order', order.status)}
                              </Badge>
                              <p className="text-sm text-slate-600 mt-1">
                                {formatDate(order.created_at)}
                              </p>
                            </div>
                          </div>
                        )) || (
                          <div className="text-center py-4 text-slate-500">{t('noOrders')}</div>
                        )}
                      </div>
                    </div>
                  </Card>
                </section>

                {/* 快速操作 */}
                <section>
                  <Card>
                    <div className="p-6">
                      <div className="flex items-center text-blue-600 mb-4">
                        <TrendingUp size={20} className="mr-2" />
                        <h2 className="text-lg font-semibold">{t('quickActions')}</h2>
                      </div>
                      <h3 className="text-sm text-slate-600 mb-4">{t('quickActionsHint')}</h3>
                      <div className="space-y-3">
                        {quickActions.length > 0 ? quickActions.map(({ label, icon: Icon, onClick }) => (
                          <Button
                            key={label}
                            variant="outline"
                            className="w-full justify-start"
                            onClick={onClick}
                          >
                            <Icon size={16} className="mr-2" />
                            {label}
                          </Button>
                        )) : (
                          <p className="text-sm text-slate-500">{t('viewOnly')}</p>
                        )}
                      </div>
                    </div>
                  </Card>
                </section>
              </div>
            </>
          ) : (
            <Card>
              <CardContent className="p-6">
                <div className="text-center text-gray-700">{t('terms:selectOrganization')}</div>
              </CardContent>
            </Card>
          )}

          {/* 對話框 */}
          <CreateProductDialog
            open={createProductOpen}
            onOpenChange={setCreateProductOpen}
            onProductCreated={handleProductCreated}
          />
          <CreateCustomerDialog
            open={createCustomerOpen}
            onOpenChange={setCreateCustomerOpen}
            onCustomerCreated={handleCustomerCreated}
          />
          <CreatePurchaseDialog
            open={createPurchaseOpen}
            onOpenChange={setCreatePurchaseOpen}
          />
          <CreateShippingDialog
            open={createShippingOpen}
            onOpenChange={setCreateShippingOpen}
          />
        </div>
      </Layout>
    </>
  );
};

export default Dashboard;
