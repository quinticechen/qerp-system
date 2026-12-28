
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { PartnerDialog } from '@/components/common/PartnerDialog';
import type { PartnerRow } from '@/lib/partnerForm';
import { EnhancedTable, TableColumn } from '@/components/ui/enhanced-table';
import { useCurrentOrganization } from '@/hooks/useCurrentOrganization';
import { usePermissions } from '@/hooks/usePermissions';
import { Badge } from '@/components/ui/badge';
import { useOpenRecordFromUrl } from '@/hooks/useOpenRecordFromUrl';

export const FactoryList = () => {
  const { t } = useTranslation(['partner', 'terms', 'common']);
  const { hasPermission } = usePermissions();
  const canEdit = hasPermission('canEditFactories');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  useOpenRecordFromUrl(setSelectedId);
  const { organizationId, hasOrganization } = useCurrentOrganization();

  const { data: factories, isLoading } = useQuery({
    queryKey: ['factories', organizationId],
    queryFn: async () => {
      if (!organizationId) {
        console.log('No organization ID available');
        return [];
      }

      console.log('Fetching factories for organization:', organizationId);
      const { data, error } = await supabase
        .from('factories')
        .select('*')
        .eq('organization_id', organizationId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching factories:', error);
        throw error;
      }

      console.log('Fetched factories:', data);
      return data;
    },
    enabled: hasOrganization
  });

  const handleView = (row: PartnerRow) => setSelectedId(row.id);

  const columns: TableColumn[] = [
    {
      key: 'name',
      title: t('factory.name'),
      sortable: true,
      filterable: false,
      render: (value) => <span className="font-medium text-gray-900">{value}</span>
    },
    {
      key: 'contact_person',
      title: t('contactPerson'),
      sortable: true,
      filterable: false,
      render: (value) => <span className="text-gray-700">{value || '-'}</span>
    },
    {
      key: 'phone',
      title: t('phone'),
      sortable: true,
      filterable: false,
      render: (value) => <span className="text-gray-700">{value || '-'}</span>
    },
    {
      key: 'landline_phone',
      title: t('landlinePhone'),
      sortable: true,
      filterable: false,
      render: (value) => <span className="text-gray-700">{value || '-'}</span>
    },
    {
      key: 'fax',
      title: t('fax'),
      sortable: true,
      filterable: false,
      render: (value) => <span className="text-gray-700">{value || '-'}</span>
    },
    {
      key: 'email',
      title: 'Email',
      sortable: true,
      filterable: false,
      render: (value) => <span className="text-gray-700">{value || '-'}</span>
    },
    {
      key: 'address',
      title: t('address'),
      sortable: false,
      filterable: false,
      render: (value) => (
        <span className="text-gray-700 max-w-xs truncate block">
          {value || '-'}
        </span>
      )
    },
    {
      key: 'is_active',
      title: t('terms:status'),
      sortable: true,
      filterable: true,
      filterOptions: [
        { value: 'true', label: t('terms:active') },
        { value: 'false', label: t('terms:inactive') },
      ],
      render: (value) => (
        <Badge variant="outline" className={value ? 'bg-green-100 text-green-800 border-green-200' : 'bg-gray-100 text-gray-600 border-gray-200'}>
          {value ? t('terms:active') : t('terms:inactive')}
        </Badge>
      )
    },
    {
      key: 'note',
      title: t('terms:note'),
      sortable: false,
      filterable: false,
      render: (value) => (
        <span className="text-gray-700 max-w-xs truncate block">
          {value || '-'}
        </span>
      )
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
          <CardTitle className="text-gray-900">{t('factory.list')}</CardTitle>
        </CardHeader>
        <CardContent>
          <EnhancedTable
            columns={columns}
            data={factories || []}
            loading={isLoading}
            searchPlaceholder={t('factory.search')}
            emptyMessage={t('factory.empty')}
            onRowClick={handleView}
          />
        </CardContent>
      </Card>

      <PartnerDialog
        kind="factory"
        partner={(factories ?? []).find((row) => row.id === selectedId) ?? null}
        open={selectedId !== null}
        onOpenChange={(open) => !open && setSelectedId(null)}
        canEdit={canEdit}
      />
    </div>
  );
};
