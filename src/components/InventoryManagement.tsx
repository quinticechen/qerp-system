
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus } from 'lucide-react';
import { InventoryList } from './inventory/InventoryList';
import { InventorySummary } from './inventory/InventorySummary';
import { PendingInventorySection } from './inventory/PendingInventorySection';
import { PendingShippingSection } from './inventory/PendingShippingSection';
import { CreateInventoryDialog } from './inventory/CreateInventoryDialog';
import { PermissionGate } from '@/components/PermissionGate';
import { usePermissions } from '@/hooks/usePermissions';
import { useSearchParams } from 'react-router-dom';
import { OPEN_TAB_PARAM } from '@/hooks/useOpenRecordFromUrl';

const InventoryManagement = () => {
  const { t } = useTranslation(['inventory', 'terms', 'common']);
  const { hasPermission } = usePermissions();
  const canEditInventory = hasPermission('canEditInventory');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("summary");
  // ?tab=records&open=<id> (after a Query confirmation): show 入庫記錄; InventoryList opens the record.
  const [searchParams] = useSearchParams();
  const requestedTab = searchParams.get(OPEN_TAB_PARAM);
  useEffect(() => {
    if (requestedTab) setActiveTab(requestedTab);
  }, [requestedTab]);
  const [selectedInventoryId, setSelectedInventoryId] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">{t('common:nav.inventory')}</h2>
        <PermissionGate permission="canCreateInventory">
          <Button 
            onClick={() => setIsCreateDialogOpen(true)}
            className="bg-blue-600 text-white hover:bg-blue-700 border-0 shadow-sm"
          >
            <Plus className="mr-2 h-4 w-4" />
            {t('receive')}
          </Button>
        </PermissionGate>
      </div>
      
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="summary" className="text-gray-900 data-[state=active]:text-gray-900 data-[state=inactive]:text-gray-600">{t('tabs.summary')}</TabsTrigger>
          <TabsTrigger value="pending-inventory" className="text-gray-900 data-[state=active]:text-gray-900 data-[state=inactive]:text-gray-600">{t('terms:pendingReceiving')}</TabsTrigger>
          <TabsTrigger value="pending-shipping" className="text-gray-900 data-[state=active]:text-gray-900 data-[state=inactive]:text-gray-600">{t('terms:pendingShipping')}</TabsTrigger>
          <TabsTrigger value="records" className="text-gray-900 data-[state=active]:text-gray-900 data-[state=inactive]:text-gray-600">{t('tabs.records')}</TabsTrigger>
        </TabsList>
        
        <TabsContent value="summary">
          <InventorySummary readOnly={!canEditInventory} />
        </TabsContent>
        
        <TabsContent value="pending-inventory">
          <PendingInventorySection />
        </TabsContent>
        
        <TabsContent value="pending-shipping">
          <PendingShippingSection />
        </TabsContent>
        
        <TabsContent value="records">
          <InventoryList selectedInventoryId={selectedInventoryId} onInventorySelected={setSelectedInventoryId} readOnly={!canEditInventory} />
        </TabsContent>
      </Tabs>
      
      <CreateInventoryDialog 
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        onInventoryCreated={(inventoryId) => {
          setActiveTab("records");
          setSelectedInventoryId(inventoryId);
        }}
      />
    </div>
  );
};

export default InventoryManagement;
