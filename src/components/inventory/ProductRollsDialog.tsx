import { ROW_FOCUS, rowActivation } from '@/lib/rowActivation';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useProductRolls } from '@/hooks/useInventoryEditing';
import { RecordDialog } from '@/components/common/RecordDialog';
import { RollDialog } from './RollDialog';
import { qualityLabel } from '@/lib/fabricQuality';
import { useFormat } from '@/hooks/useFormat';

export interface ProductRollsTarget {
  productId: string;
  productName: string;
  color: string | null;
}

interface ProductRollsDialogProps {
  product: ProductRollsTarget | null;
  organizationId: string | null | undefined;
  onOpenChange: (open: boolean) => void;
  // Open rolls without the 編輯 button (members without canEditInventory)
  readOnly?: boolean;
}

// The rolls of one product that hold stock; a row opens the roll
export const ProductRollsDialog = ({ product, organizationId, onOpenChange, readOnly = false }: ProductRollsDialogProps) => {
  const { t } = useTranslation(['inventory', 'terms', 'common']);
  const { formatDate } = useFormat();
  const { data: rolls, isLoading } = useProductRolls(product?.productId ?? null);
  const [openRollId, setOpenRollId] = useState<string | null>(null);
  const openRoll = rolls?.find((roll) => roll.id === openRollId) ?? null;

  const title = product ? t('productRolls.title', { product: product.productName, color: product.color ? ` - ${product.color}` : '' }) : '';

  return (
    <>
      <RecordDialog open={!!product} onOpenChange={onOpenChange} mode="view" title={title} description={t('productRolls.description')} size="xl">
        {isLoading ? (
          <div className="py-4 text-center text-gray-500">{t('common:loading')}</div>
        ) : !rolls || rolls.length === 0 ? (
          <div className="py-4 text-center text-gray-500">{t('productRolls.empty')}</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('rollNumber')}</TableHead>
                <TableHead>{t('terms:purchaseNumber')}</TableHead>
                <TableHead>{t('arrivalDate')}</TableHead>
                <TableHead>{t('warehouse')}</TableHead>
                <TableHead>{t('shelf')}</TableHead>
                <TableHead className="text-center">{t('quality')}</TableHead>
                <TableHead className="text-right">{t('receivedWeight')}</TableHead>
                <TableHead className="text-right">{t('currentWeight')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rolls.map((roll) => (
                <TableRow key={roll.id} className={`cursor-pointer ${ROW_FOCUS}`} {...rowActivation(() => setOpenRollId(roll.id))}>
                  <TableCell className="font-medium text-gray-900">{roll.roll_number}</TableCell>
                  <TableCell className="text-gray-700">{roll.inventories?.purchase_orders?.po_number ?? '-'}</TableCell>
                  <TableCell className="text-gray-700">
                    {roll.inventories ? formatDate(roll.inventories.arrival_date) : '-'}
                  </TableCell>
                  <TableCell className="text-gray-700">{roll.warehouses?.name ?? '-'}</TableCell>
                  <TableCell className="text-gray-700">{roll.shelf || '-'}</TableCell>
                  <TableCell className="text-center">
                    <Badge variant="outline">{qualityLabel(roll.quality)}</Badge>
                  </TableCell>
                  <TableCell className="text-right text-gray-900">{roll.quantity.toFixed(2)}</TableCell>
                  <TableCell className="text-right text-gray-900">{roll.current_quantity.toFixed(2)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </RecordDialog>

      <RollDialog
        roll={openRoll}
        organizationId={organizationId}
        onOpenChange={(isOpen) => !isOpen && setOpenRollId(null)}
        canEdit={!readOnly}
      />
    </>
  );
};
