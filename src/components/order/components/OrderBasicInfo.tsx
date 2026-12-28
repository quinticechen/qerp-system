import React from 'react';
import { useTranslation } from 'react-i18next';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { Combobox } from '@/components/ui/combobox';
import { FactorySelector } from '../FactorySelector';

interface Customer {
  id: string;
  name: string;
}

interface OrderBasicInfoProps {
  generatedOrderNumber: string;
  selectedCustomer: string;
  onCustomerChange: (customerId: string) => void;
  selectedFactoryIds: string[];
  onFactoriesChange: (factoryIds: string[]) => void;
  customers: Customer[];
  onCreateCustomer: () => void;
  onCreateFactory: () => void;
  customerError?: string;
}

export const OrderBasicInfo: React.FC<OrderBasicInfoProps> = ({
  generatedOrderNumber,
  selectedCustomer,
  onCustomerChange,
  selectedFactoryIds,
  onFactoriesChange,
  customers,
  onCreateCustomer,
  onCreateFactory,
  customerError,
}) => {
  const { t } = useTranslation(['order', 'terms', 'common']);
  // Prepare customer options for combobox
  const customerOptions = customers?.map(customer => ({
    value: customer.id,
    label: customer.name,
  })) || [];

  return (
    <div className="space-y-6">
      {/* Order Number Preview */}
      <div className="bg-blue-50 p-4 rounded-lg">
        <Label className="text-gray-800 font-semibold">{t('form.expectedNumber')}</Label>
        <div className="text-lg font-mono text-blue-800 mt-1">{generatedOrderNumber}</div>
        <div className="text-xs text-gray-600 mt-1">{t('form.numberHint')}</div>
      </div>

      {/* Customer Selection */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-gray-800">{t('terms:customerRequired')}</Label>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={onCreateCustomer}
            aria-label={t('terms:newCustomer')}
            title={t('terms:newCustomer')}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        <Combobox
          aria-label={t('terms:selectCustomer')}
          options={customerOptions}
          value={selectedCustomer}
          onValueChange={onCustomerChange}
          placeholder={t('terms:selectCustomer')}
          searchPlaceholder={t('terms:searchCustomer')}
          emptyText={t('form.customerEmpty')}
          className="w-full"
        />
        {customerError && (
          <p className="text-sm text-red-600">{customerError}</p>
        )}
      </div>

      {/* Factory Selection */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-gray-800">{t('form.factories')}</Label>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={onCreateFactory}
            aria-label={t('terms:newFactory')}
            title={t('terms:newFactory')}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        <FactorySelector 
          selectedFactoryIds={selectedFactoryIds}
          onFactoriesChange={onFactoriesChange}
        />
      </div>
    </div>
  );
};