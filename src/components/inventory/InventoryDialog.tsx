import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { supabase } from '@/integrations/supabase/client';
import { apiErrorMessage } from '@/lib/api/client';
import { useToast } from '@/hooks/use-toast';
import {
  EditableInventoryRoll,
  InventoryRollRow,
  toEditableInventoryRoll,
  useSaveInventoryBatch,
  useWarehouseOptions,
} from '@/hooks/useInventoryEditing';
import { useProductOptions } from '@/hooks/useProductOptions';
import { RecordDialog } from '@/components/common/RecordDialog';
import { DetailSection } from '@/components/common/DetailSection';
import { DetailField } from '@/components/common/DetailField';
import { FormField } from '@/components/common/FormField';
import { InventoryRollsEditor } from './InventoryRollsEditor';
import { qualityLabel } from '@/lib/fabricQuality';
import { useFormat } from '@/hooks/useFormat';

// The receiving batch fields the dialog shows; the list row has more
export interface InventoryRecord {
  id: string;
  organization_id: string | null;
  arrival_date: string;
  note: string | null;
  receipt_number?: string | null;
  created_at?: string;
  user_id?: string | null;
  factories?: { name: string } | null;
  purchase_orders?: { po_number: string } | null;
}

interface InventoryDialogProps {
  // Pass the row from the latest list data so the view shows saved changes
  inventory: InventoryRecord;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canEdit: boolean;
}

const QUALITY_CLASSES: Record<string, string> = {
  A: 'bg-green-100 text-green-800',
  B: 'bg-blue-100 text-blue-800',
  C: 'bg-yellow-100 text-yellow-800',
  D: 'bg-red-100 text-red-800',
  defective: 'bg-gray-100 text-gray-800',
};

// A receiving batch: its date, note and every roll; the factory follows the purchase order
export const InventoryDialog = ({ inventory, open, onOpenChange, canEdit }: InventoryDialogProps) => {
  const { t } = useTranslation(['inventory', 'terms', 'common']);
  const { formatDate, formatDateTime } = useFormat();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [arrivalDate, setArrivalDate] = useState('');
  const [note, setNote] = useState('');
  const [rolls, setRolls] = useState<EditableInventoryRoll[]>([]);
  const [saveError, setSaveError] = useState<string | null>(null);
  const saveBatch = useSaveInventoryBatch();
  const { data: products = [] } = useProductOptions(editing ? inventory.organization_id : null);
  const { data: warehouses = [] } = useWarehouseOptions(editing ? inventory.organization_id : null);

  const { data: inventoryRolls, isLoading } = useQuery({
    queryKey: ['inventoryRolls', inventory.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('inventory_rolls')
        .select(`
          *,
          products_new:product_id (id, name, color),
          warehouses:warehouse_id (id, name)
        `)
        .eq('inventory_id', inventory.id);
      if (error) throw error;
      return data;
    },
    enabled: open,
  });

  useEffect(() => {
    if (open) setEditing(false);
  }, [open, inventory.id]);

  const startEditing = () => {
    setArrivalDate((inventory.arrival_date ?? '').slice(0, 10));
    setNote(inventory.note ?? '');
    setRolls((inventoryRolls ?? []).map((roll) => toEditableInventoryRoll(roll as InventoryRollRow)));
    setSaveError(null);
    setEditing(true);
  };

  const cancelEditing = () => {
    setSaveError(null);
    setEditing(false);
  };

  const validate = (): string | null => {
    if (!arrivalDate) return t('record.missingArrivalDate');
    if (rolls.length === 0) return t('record.missingRolls');
    if (rolls.some((roll) => !roll.product_id || !roll.warehouse_id)) return t('record.missingRollFields');
    if (rolls.some((roll) => !(Number(roll.quantity) > 0))) return t('record.invalidWeight');
    if (rolls.some((roll) => !roll.id && !roll.roll_number.trim())) return t('record.missingRollNumber');
    return null;
  };

  const handleSubmit = () => {
    const problem = validate();
    setSaveError(problem);
    if (problem || !inventory.organization_id) return;
    saveBatch.mutate(
      { organizationId: inventory.organization_id, inventoryId: inventory.id, edits: { arrival_date: arrivalDate, note, rolls } },
      {
        onSuccess: () => {
          toast({ title: t('record.updated') });
          setEditing(false);
        },
        onError: (error: Error) => setSaveError(apiErrorMessage(error)),
      },
    );
  };

  const totalQuantity = inventoryRolls?.reduce((total, roll) => total + roll.quantity, 0) || 0;
  const totalCurrentQuantity = inventoryRolls?.reduce((total, roll) => total + roll.current_quantity, 0) || 0;
  const totalRolls = inventoryRolls?.length || 0;

  return (
    <RecordDialog
      open={open}
      onOpenChange={onOpenChange}
      mode={editing ? 'edit' : 'view'}
      title={editing ? t('record.edit') : t('record.details')}
      description={inventory.receipt_number ? t('record.number', { number: inventory.receipt_number }) : undefined}
      size="2xl"
      history={{
        recordId: inventory.id,
        creation: { tableName: 'inventories', createdBy: inventory.user_id ?? null, createdAt: inventory.created_at },
      }}
      onEdit={canEdit ? startEditing : undefined}
      onCancelEdit={cancelEditing}
      onSubmit={handleSubmit}
      submitting={saveBatch.isPending}
      error={saveError}
    >
      {editing ? (
        <>
          <DetailSection title={t('terms:basicInfo')}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <DetailField label={t('record.purchaseNumber')}>{inventory.purchase_orders?.po_number}</DetailField>
              <DetailField label={t('terms:factory')}>{inventory.factories?.name}</DetailField>
              <FormField label={t('arrivalDate')} htmlFor="inventory-arrival-date" required>
                <Input id="inventory-arrival-date" type="date" value={arrivalDate} onChange={(e) => setArrivalDate(e.target.value)} />
              </FormField>
              <FormField label={t('terms:note')} htmlFor="inventory-note" wide>
                <Textarea id="inventory-note" value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
              </FormField>
            </div>
          </DetailSection>

          <DetailSection title={t('rollDetails')}>
            <InventoryRollsEditor rolls={rolls} onChange={setRolls} products={products} warehouses={warehouses} />
          </DetailSection>
        </>
      ) : (
        <>
          <DetailSection title={t('terms:basicInfo')} fields>
            <DetailField label={t('record.purchaseNumber')}>{inventory.purchase_orders?.po_number}</DetailField>
            <DetailField label={t('terms:factory')}>{inventory.factories?.name}</DetailField>
            <DetailField label={t('arrivalDate')}>{inventory.arrival_date ? formatDate(inventory.arrival_date) : null}</DetailField>
            <DetailField label={t('terms:createdAt')}>{inventory.created_at ? formatDateTime(inventory.created_at) : null}</DetailField>
            <DetailField label={t('terms:note')} wide>{inventory.note}</DetailField>
          </DetailSection>

          <DetailSection title={t('record.statistics')} fields>
            <DetailField label={t('record.totalReceived')}>{t('terms:kg', { amount: totalQuantity.toFixed(2) })}</DetailField>
            <DetailField label={t('record.currentStock')}>{t('terms:kg', { amount: totalCurrentQuantity.toFixed(2) })}</DetailField>
            <DetailField label={t('terms:totalRolls')}>{t('terms:rolls', { count: totalRolls })}</DetailField>
          </DetailSection>

          <DetailSection title={t('rollDetails')}>
            {isLoading ? (
              <div className="py-4 text-center text-gray-500">{t('common:loading')}</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('rollNumber')}</TableHead>
                    <TableHead>{t('terms:product')}</TableHead>
                    <TableHead>{t('warehouse')}</TableHead>
                    <TableHead>{t('shelf')}</TableHead>
                    <TableHead className="text-center">{t('quality')}</TableHead>
                    <TableHead className="text-right">{t('receivedWeight')}</TableHead>
                    <TableHead className="text-right">{t('currentWeight')}</TableHead>
                    <TableHead className="text-center">{t('terms:status')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {inventoryRolls?.map((roll) => {
                    const qualityClass = QUALITY_CLASSES[roll.quality] ?? 'bg-gray-100 text-gray-800';
                    return (
                      <TableRow key={roll.id}>
                        <TableCell className="font-medium text-gray-900">{roll.roll_number}</TableCell>
                        <TableCell className="text-gray-900">
                          {roll.products_new?.name} {roll.products_new?.color && `- ${roll.products_new.color}`}
                        </TableCell>
                        <TableCell className="text-gray-700">{roll.warehouses?.name}</TableCell>
                        <TableCell className="text-gray-700">{roll.shelf || '-'}</TableCell>
                        <TableCell className="text-center">
                          <Badge className={`${qualityClass} border-0`}>{qualityLabel(roll.quality)}</Badge>
                        </TableCell>
                        <TableCell className="text-right text-gray-900">{roll.quantity.toFixed(2)}</TableCell>
                        <TableCell className="text-right text-gray-900">{roll.current_quantity.toFixed(2)}</TableCell>
                        <TableCell className="text-center">
                          {roll.is_allocated ? (
                            <Badge className="border-0 bg-orange-100 text-orange-800">{t('record.allocated')}</Badge>
                          ) : roll.current_quantity > 0 ? (
                            <Badge className="border-0 bg-green-100 text-green-800">{t('record.available')}</Badge>
                          ) : (
                            <Badge className="border-0 bg-gray-100 text-gray-800">{t('record.usedUp')}</Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </DetailSection>
        </>
      )}
    </RecordDialog>
  );
};
