
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { OrderList } from './order/OrderList';
import { CreateOrderDialog } from './order/CreateOrderDialog';
import { PermissionGate } from '@/components/PermissionGate';

const OrderManagement = () => {
  const { t } = useTranslation(['order', 'terms', 'common']);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">{t('common:nav.order')}</h2>
        <PermissionGate permission="canCreateOrders">
          <Button 
            onClick={() => setIsCreateDialogOpen(true)}
            className="bg-blue-600 text-white hover:bg-blue-700 border-0 shadow-sm"
          >
            <Plus className="mr-2 h-4 w-4" />
            {t('new')}
          </Button>
        </PermissionGate>
      </div>
      
      <OrderList />
      
      <CreateOrderDialog 
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
      />
    </div>
  );
};

export default OrderManagement;
