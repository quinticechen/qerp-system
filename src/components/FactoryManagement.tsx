import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { FactoryList } from './factory/FactoryList';
import { CreateFactoryDialog } from './common/CreateFactoryDialog';
import { PermissionGate } from '@/components/PermissionGate';

const FactoryManagement = () => {
  const { t } = useTranslation(['partner', 'terms', 'common']);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

  const handleFactoryCreated = () => {
    // This will be handled by the FactoryList component's refetch
    setIsCreateDialogOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">{t('common:nav.factory')}</h2>
        <PermissionGate permission="canCreateFactories">
          <Button 
            onClick={() => setIsCreateDialogOpen(true)}
            className="bg-blue-600 text-white hover:bg-blue-700 border-0 shadow-sm"
          >
            <Plus className="mr-2 h-4 w-4" />
            {t('factory.new')}
          </Button>
        </PermissionGate>
      </div>
      
      <FactoryList />
      
      <CreateFactoryDialog 
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        onFactoryCreated={handleFactoryCreated}
      />
    </div>
  );
};

export default FactoryManagement;