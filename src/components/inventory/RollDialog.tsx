import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useUpdateInventoryRoll, useWarehouseOptions, type ProductRoll } from '@/hooks/useInventoryEditing';
import type { RollEdits } from '@/lib/inventoryService';
import { FabricQuality, qualityLabel, qualityOptions } from '@/lib/fabricQuality';
import { RecordDialog } from '@/components/common/RecordDialog';
import { DetailSection } from '@/components/common/DetailSection';
import { DetailField } from '@/components/common/DetailField';
import { FormField } from '@/components/common/FormField';
import { NumberInput } from '@/components/common/NumberInput';
import { useFormat } from '@/hooks/useFormat';
import { apiErrorMessage } from '@/lib/api/client';

interface RollDialogProps {
  // Pass the row from the latest list data so the view shows saved changes
  roll: ProductRoll | null;
  organizationId: string | null | undefined;
  onOpenChange: (open: boolean) => void;
  canEdit: boolean;
}


// One roll of stock: where it is, its grade and weight; the shipped weight stays fixed when the weight changes
export const RollDialog = ({ roll, organizationId, onOpenChange, canEdit }: RollDialogProps) => {
  const { t } = useTranslation(['inventory', 'terms', 'common']);
  const { formatDate } = useFormat();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const { data: warehouses } = useWarehouseOptions(editing ? organizationId : null);
  const updateRoll = useUpdateInventoryRoll();
  const [warehouseId, setWarehouseId] = useState('');
  const [shelf, setShelf] = useState('');
  const [quality, setQuality] = useState<FabricQuality>('A');
  const [quantity, setQuantity] = useState('');
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    setEditing(false);
  }, [roll?.id]);

  if (!roll) return null;

  const shipped = roll.quantity - roll.current_quantity;
  const parsedQuantity = Number(quantity);
  const quantityIsValid = quantity.trim() !== '' && parsedQuantity > 0;
  const previewCurrent = quantityIsValid ? parsedQuantity - shipped : roll.current_quantity;

  const startEditing = () => {
    setWarehouseId(roll.warehouse_id);
    setShelf(roll.shelf ?? '');
    setQuality(roll.quality);
    setQuantity(String(roll.quantity));
    setSaveError(null);
    setEditing(true);
  };

  const handleSave = () => {
    if (!quantityIsValid) {
      setSaveError(t('roll.invalidWeight'));
      return;
    }

    // Only send fields the user actually changed
    const edits: RollEdits = {};
    if (warehouseId !== roll.warehouse_id) edits.warehouse_id = warehouseId;
    const trimmedShelf = shelf.trim() || null;
    if (trimmedShelf !== roll.shelf) edits.shelf = trimmedShelf;
    if (quality !== roll.quality) edits.quality = quality;
    if (parsedQuantity !== roll.quantity) edits.quantity = parsedQuantity;

    if (Object.keys(edits).length === 0) {
      setEditing(false);
      return;
    }
    if (!organizationId) return;

    setSaveError(null);
    updateRoll.mutate(
      { organizationId, roll, edits },
      {
        onSuccess: () => {
          toast({ title: t('roll.updated'), description: roll.roll_number });
          setEditing(false);
        },
        onError: (error: Error) => setSaveError(apiErrorMessage(error)),
      },
    );
  };

  return (
    <RecordDialog
      open
      onOpenChange={onOpenChange}
      mode={editing ? 'edit' : 'view'}
      title={editing ? t('roll.edit', { number: roll.roll_number }) : t('roll.title', { number: roll.roll_number })}
      description={editing ? t('roll.shippedKept', { amount: shipped.toFixed(2) }) : undefined}
      history={{ recordId: roll.id }}
      onEdit={canEdit ? startEditing : undefined}
      onCancelEdit={() => setEditing(false)}
      onSubmit={handleSave}
      submitting={updateRoll.isPending}
      error={saveError}
    >
      {editing ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label={t('warehouse')} htmlFor="roll-warehouse">
            <Select value={warehouseId} onValueChange={setWarehouseId}>
              <SelectTrigger id="roll-warehouse">
                <SelectValue placeholder={t('selectWarehouse')} />
              </SelectTrigger>
              <SelectContent>
                {warehouses?.map((warehouse) => (
                  <SelectItem key={warehouse.id} value={warehouse.id}>
                    {warehouse.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField label={t('shelf')} htmlFor="roll-shelf">
            <Input id="roll-shelf" value={shelf} onChange={(e) => setShelf(e.target.value)} placeholder={t('shelfExample')} />
          </FormField>
          <FormField label={t('quality')} htmlFor="roll-quality">
            <Select value={quality} onValueChange={(value) => setQuality(value as FabricQuality)}>
              <SelectTrigger id="roll-quality">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {qualityOptions().map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField label={t('receivedWeightKg')} htmlFor="roll-quantity" hint={t('currentWeightKg', { amount: previewCurrent.toFixed(2) })}>
            <NumberInput id="roll-quantity" value={quantity} onValueChange={setQuantity} />
          </FormField>
        </div>
      ) : (
        <DetailSection fields>
          <DetailField label={t('terms:purchaseNumber')}>{roll.inventories?.purchase_orders?.po_number}</DetailField>
          <DetailField label={t('arrivalDate')}>
            {roll.inventories?.arrival_date ? formatDate(roll.inventories.arrival_date) : null}
          </DetailField>
          <DetailField label={t('warehouse')}>{roll.warehouses?.name}</DetailField>
          <DetailField label={t('shelf')}>{roll.shelf}</DetailField>
          <DetailField label={t('quality')}>{qualityLabel(roll.quality)}</DetailField>
          <DetailField label={t('shippedWeight')}>{t('terms:kg', { amount: shipped.toFixed(2) })}</DetailField>
          <DetailField label={t('receivedWeight')}>{t('terms:kg', { amount: roll.quantity.toFixed(2) })}</DetailField>
          <DetailField label={t('currentWeight')}>{t('terms:kg', { amount: roll.current_quantity.toFixed(2) })}</DetailField>
        </DetailSection>
      )}
    </RecordDialog>
  );
};
