import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { CustomerList } from './customer/CustomerList';
import { CreateCustomerDialog } from './common/CreateCustomerDialog';
import { PermissionGate } from '@/components/PermissionGate';

const CustomerManagement = () => {
  const { t } = useTranslation(['partner', 'terms', 'common']);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

  const handleCustomerCreated = () => {
    // This will be handled by the CustomerList component's refetch
    setIsCreateDialogOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">{t('common:nav.customer')}</h2>
        <PermissionGate permission="canCreateCustomers">
          <Button 
            onClick={() => setIsCreateDialogOpen(true)}
            className="bg-blue-600 text-white hover:bg-blue-700 border-0 shadow-sm"
          >
            <Plus className="mr-2 h-4 w-4" />
            {t('customer.new')}
          </Button>
        </PermissionGate>
      </div>
      
      <CustomerList />
      
      <CreateCustomerDialog 
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        onCustomerCreated={handleCustomerCreated}
      />
    </div>
  );
};

export default CustomerManagement;