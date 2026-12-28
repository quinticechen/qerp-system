
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus } from 'lucide-react';
import { PurchaseList } from './purchase/PurchaseList';
import { CreatePurchaseDialog } from './purchase/CreatePurchaseDialog';
import { PendingInventorySection } from './inventory/PendingInventorySection';
import { PermissionGate } from '@/components/PermissionGate';
import { useOpenRecordFromUrl } from '@/hooks/useOpenRecordFromUrl';

const PurchaseManagement = () => {
  const { t } = useTranslation(['purchase', 'terms', 'common']);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedPurchaseId, setSelectedPurchaseId] = useState<string | null>(null);
  useOpenRecordFromUrl(setSelectedPurchaseId);

  // A newly created purchase order opens in the list's dialog
  const handleCreateSuccess = (purchase: { id: string }) => setSelectedPurchaseId(purchase.id);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">{t('common:nav.purchase')}</h2>
        <PermissionGate permission="canCreatePurchases">
          <Button 
            onClick={() => setIsCreateDialogOpen(true)}
            className="bg-blue-600 text-white hover:bg-blue-700 border-0 shadow-sm"
          >
            <Plus className="mr-2 h-4 w-4" />
            {t('new')}
          </Button>
        </PermissionGate>
      </div>
      
      <Tabs defaultValue="orders" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="orders" className="text-gray-900 data-[state=active]:text-gray-900 data-[state=inactive]:text-gray-600">{t('tabs.orders')}</TabsTrigger>
          <TabsTrigger value="pending-inventory" className="text-gray-900 data-[state=active]:text-gray-900 data-[state=inactive]:text-gray-600">{t('terms:pendingReceiving')}</TabsTrigger>
        </TabsList>
        
        <TabsContent value="orders">
          <PurchaseList selectedId={selectedPurchaseId} onSelectedIdChange={setSelectedPurchaseId} />
        </TabsContent>
        
        <TabsContent value="pending-inventory">
          <PendingInventorySection />
        </TabsContent>
      </Tabs>
      
      <CreatePurchaseDialog 
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        onSuccess={handleCreateSuccess}
      />

    </div>
  );
};

export default PurchaseManagement;
