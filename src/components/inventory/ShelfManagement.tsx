import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { EnhancedTable, type TableColumn } from '@/components/ui/enhanced-table';
import { Plus, Warehouse } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { usePermissions } from '@/hooks/usePermissions';
import { useShelves, type Shelf } from '@/hooks/useShelves';
import { CreateShelfDialog } from './CreateShelfDialog';
import { ShelfDialog } from './ShelfDialog';
import { PermissionGate } from '@/components/PermissionGate';
import { useOpenRecordFromUrl } from '@/hooks/useOpenRecordFromUrl';
import { apiErrorMessage } from '@/lib/api/client';

export const ShelfManagement: React.FC = () => {
  const { t } = useTranslation(['shelf', 'terms', 'common']);
  const { data: shelves, isLoading, error } = useShelves();
  const [openShelfId, setOpenShelfId] = useState<string | null>(null);
  useOpenRecordFromUrl(setOpenShelfId);
  const { hasPermission } = usePermissions();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const canEdit = hasPermission('canEditShelves');

  const columns: TableColumn[] = [
    {
      key: 'name',
      title: t('name'),
      sortable: true,
      render: (value: string) => (
        <div className="flex items-center gap-2">
          <Warehouse className="h-4 w-4 shrink-0 text-blue-600" />
          <span className="font-medium text-gray-900">{value}</span>
        </div>
      ),
    },
    {
      key: 'rollCount',
      title: t('list.rolls'),
      sortable: true,
      render: (value: number) => <span className="text-gray-700">{value > 0 ? t('terms:rolls', { count: value }) : '-'}</span>,
    },
    {
      key: 'totalQuantity',
      title: t('list.stockKg'),
      sortable: true,
      render: (value: number, row: Shelf) =>
        row.rollCount > 0 ? (
          <span className="text-gray-700">{value.toFixed(2)}</span>
        ) : (
          <span className="text-gray-400">{t('list.emptyShelf')}</span>
        ),
    },
    {
      key: 'isActive',
      title: t('terms:status'),
      sortable: true,
      render: (value: boolean) => (
        <Badge
          variant="outline"
          className={value ? 'border-green-200 bg-green-100 text-green-800' : 'border-gray-300 bg-gray-100 text-gray-600'}
        >
          {value ? t('terms:active') : t('terms:inactive')}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">{t('common:nav.shelf')}</h2>
        <PermissionGate permission="canCreateShelves">
          <Button
            onClick={() => setIsCreateDialogOpen(true)}
            className="bg-blue-600 text-white hover:bg-blue-700 border-0 shadow-sm"
          >
            <Plus className="mr-2 h-4 w-4" />
            {t('new')}
          </Button>
        </PermissionGate>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-gray-900">{t('list.title')}</CardTitle>
          <CardDescription className="text-gray-700"> 
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error ? (
            <p className="text-red-600">{t('list.loadError', { message: apiErrorMessage(error) })}</p>
          ) : (
            <EnhancedTable
              columns={columns}
              data={shelves || []}
              loading={isLoading}
              searchPlaceholder={t('list.search')}
              emptyMessage={t('list.empty')}
              onRowClick={(row: Shelf) => setOpenShelfId(row.id)}
            />
          )}
        </CardContent>
      </Card>

      <ShelfDialog
        shelf={shelves?.find((shelf) => shelf.id === openShelfId) ?? null}
        onOpenChange={(open) => !open && setOpenShelfId(null)}
        canEdit={canEdit}
        existingShelves={shelves || []}
      />
      <CreateShelfDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        existingShelves={shelves || []}
      />
    </div>
  );
};
