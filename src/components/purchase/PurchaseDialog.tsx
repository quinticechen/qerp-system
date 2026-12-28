import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import {
  EditablePurchaseOrderItem,
  toEditablePurchaseOrderItem,
  toPurchaseOrderItemsPayload,
  usePurchaseOrderItems,
} from '@/hooks/usePurchaseOrderItems';
import { productLabel, useProductOptions } from '@/hooks/useProductOptions';
import { cancelPurchaseOrder, updatePurchaseOrder, type PurchaseOrderChanges } from '@/lib/api/purchases';
import { apiErrorMessage } from '@/lib/api/client';
import { arrivalDatesOf, lastArrivalDate, type PurchaseReceipt } from '@/lib/purchaseArrivals';
import { statusLabel } from '@/lib/statusLabels';
import { RecordDialog } from '@/components/common/RecordDialog';
import { DetailSection } from '@/components/common/DetailSection';
import { DetailField } from '@/components/common/DetailField';
import { FormField } from '@/components/common/FormField';
import { CancelRecordButton } from '@/components/common/CancelRecordButton';
import { ProductLinesView } from '@/components/common/ProductLinesView';
import { PurchaseLineItemsEditor } from './PurchaseLineItemsEditor';
import { useFormat } from '@/hooks/useFormat';

type EditableStatus = NonNullable<PurchaseOrderChanges['status']>;

const EDITABLE_STATUSES: EditableStatus[] = ['pending', 'confirmed', 'partial_received', 'completed'];

// The purchase order fields the dialog shows; the list row has more
export interface PurchaseRecord {
  id: string;
  organization_id: string;
  po_number: string;
  status: string;
  note: string | null;
  expected_arrival_date?: string | null;
  order_date?: string | null;
  created_at?: string;
  user_id?: string | null;
  cancel_reason?: string | null;
  factories?: { name: string } | null;
  inventories?: PurchaseReceipt[] | null;
  purchase_order_relations?: { orders: { order_number: string; note: string | null } | null }[] | null;
}

interface PurchaseDialogProps {
  // Pass the row from the latest list data so the view shows saved changes
  purchase: PurchaseRecord;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canEdit: boolean;
}

export const PurchaseDialog = ({ purchase, open, onOpenChange, canEdit }: PurchaseDialogProps) => {
  const { t } = useTranslation(['purchase', 'terms', 'common']);
  const { formatDate: formatDay, formatDateTime } = useFormat();
  const formatDate = (value: string | null | undefined) => (value ? formatDay(value) : null);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  // Cancelled purchase orders are frozen; nobody can edit them
  const isCancelled = purchase.status === 'cancelled';
  const [editing, setEditing] = useState(false);
  const [expectedArrivalDate, setExpectedArrivalDate] = useState('');
  const [note, setNote] = useState('');
  const [status, setStatus] = useState<EditableStatus>('pending');
  const [items, setItems] = useState<EditablePurchaseOrderItem[]>([]);
  const [saveError, setSaveError] = useState<string | null>(null);

  const { data: itemRows } = usePurchaseOrderItems(purchase.id, open);
  const { data: products = [] } = useProductOptions(purchase.organization_id);
  const receipts: PurchaseReceipt[] = purchase.inventories ?? [];

  useEffect(() => {
    if (open) setEditing(false);
  }, [open, purchase.id]);

  const startEditing = () => {
    setExpectedArrivalDate(purchase.expected_arrival_date || '');
    setNote(purchase.note || '');
    setStatus((purchase.status === 'partial_arrived' ? 'confirmed' : purchase.status || 'pending') as EditableStatus);
    setItems((itemRows ?? []).map(toEditablePurchaseOrderItem));
    setSaveError(null);
    setEditing(true);
  };

  const cancelEditing = () => {
    setSaveError(null);
    setEditing(false);
  };

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['purchases'] });
    queryClient.invalidateQueries({ queryKey: ['pending-inventory'] });
    queryClient.invalidateQueries({ queryKey: ['purchase-order-items', purchase.id] });
    queryClient.invalidateQueries({ queryKey: ['record-audit-logs', purchase.id] });
  };

  const updatePurchaseMutation = useMutation({
    mutationFn: () =>
      // One call saves the items, dates, note and status together; the database checks the lock rules
      updatePurchaseOrder(purchase.organization_id, purchase.id, {
        items: toPurchaseOrderItemsPayload(items),
        expected_arrival_date: expectedArrivalDate,
        note,
        // The item save recalculates status; only override it when the user changed it here
        ...(status !== purchase.status ? { status } : {}),
      }),
    onSuccess: () => {
      toast({ title: t('terms:success'), description: t('updated') });
      refresh();
      setEditing(false);
    },
    onError: (error: Error) => setSaveError(apiErrorMessage(error, t('updateError'))),
  });

  // Cancelling is refused once goods have been received against the purchase order
  const cancelPurchaseMutation = useMutation({
    mutationFn: (reason: string) => cancelPurchaseOrder(purchase.organization_id, purchase.id, reason),
    onSuccess: () => {
      toast({ title: t('terms:success'), description: t('cancelled', { number: purchase.po_number }) });
      refresh();
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      setEditing(false);
    },
    onError: (error: Error) => setSaveError(apiErrorMessage(error, t('cancelError'))),
  });

  const handleSubmit = () => {
    if (items.length === 0) {
      setSaveError(t('missingItems'));
      return;
    }
    if (items.some((item) => !item.product_id)) {
      setSaveError(t('missingItemProduct'));
      return;
    }
    if (items.some((item) => !(Number(item.quantity) > 0) || item.unit_price === '' || Number(item.unit_price) < 0)) {
      setSaveError(t('invalidAmounts'));
      return;
    }
    setSaveError(null);
    updatePurchaseMutation.mutate();
  };

  const productName = (productId: string) => {
    const product = products.find((option) => option.id === productId);
    return product ? productLabel(product) : '';
  };

  // Each product shows what has been received and on which dates
  const viewLines = (itemRows ?? []).map((row) => {
    const received = Number(row.received_quantity ?? 0);
    const dates = arrivalDatesOf(receipts, row.product_id).map((date) => t('receivedOn', { date: formatDate(date) }));
    return {
      key: row.id,
      product: productName(row.product_id),
      quantity: Number(row.ordered_quantity),
      unitPrice: Number(row.unit_price),
      rolls: row.ordered_rolls,
      notes: [...(received > 0 ? [t('terms:receivedKg', { amount: received })] : []), ...dates],
    };
  });

  const relatedOrders = (purchase.purchase_order_relations ?? [])
    .map((relation) => relation.orders)
    .filter((order): order is { order_number: string; note: string | null } => order !== null);

  return (
    <RecordDialog
      open={open}
      onOpenChange={onOpenChange}
      mode={editing ? 'edit' : 'view'}
      title={editing ? t('edit') : t('details')}
      description={t('number', { number: purchase.po_number })}
      size="xl"
      history={{
        recordId: purchase.id,
        creation: { tableName: 'purchase_orders', createdBy: purchase.user_id ?? null, createdAt: purchase.created_at },
      }}
      onEdit={canEdit && !isCancelled ? startEditing : undefined}
      onCancelEdit={cancelEditing}
      onSubmit={handleSubmit}
      submitting={updatePurchaseMutation.isPending}
      error={saveError}
      editActions={
        <CancelRecordButton
          label={t('cancel')}
          subject={purchase.po_number}
          description={t('cancelHint')}
          pending={cancelPurchaseMutation.isPending}
          onConfirm={(reason) => cancelPurchaseMutation.mutateAsync(reason).catch(() => undefined)}
        />
      }
    >
      {isCancelled && (
        <p className="rounded-md border border-gray-200 bg-gray-50 p-3 text-sm text-gray-700">
          {t('cancelledNotice', { reason: purchase.cancel_reason ? t('terms:cancelReason', { reason: purchase.cancel_reason }) : '' })}
        </p>
      )}

      {editing ? (
        <>
          <DetailSection title={t('terms:basicInfo')}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label={t('terms:status')} htmlFor="purchase-status">
                <Select value={status} onValueChange={(value: EditableStatus) => setStatus(value)}>
                  <SelectTrigger id="purchase-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EDITABLE_STATUSES.map((value) => (
                      <SelectItem key={value} value={value}>
                        {statusLabel('purchase', value)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
              <FormField label={t('terms:expectedArrival')} htmlFor="purchase-expected-arrival">
                <Input
                  id="purchase-expected-arrival"
                  type="date"
                  value={expectedArrivalDate}
                  onChange={(e) => setExpectedArrivalDate(e.target.value)}
                />
              </FormField>
              <FormField label={t('terms:note')} htmlFor="purchase-note" wide>
                <Textarea id="purchase-note" placeholder={t('terms:notePlaceholder')} value={note} onChange={(e) => setNote(e.target.value)} />
              </FormField>
            </div>
          </DetailSection>

          <DetailSection title={t('products')}>
            <PurchaseLineItemsEditor items={items} onChange={setItems} products={products} />
          </DetailSection>
        </>
      ) : (
        <>
          <DetailSection title={t('terms:basicInfo')} fields>
            <DetailField label={t('terms:factory')}>{purchase.factories?.name}</DetailField>
            <DetailField label={t('terms:status')}>
              <Badge variant="outline">{statusLabel('purchase', purchase.status)}</Badge>
            </DetailField>
            <DetailField label={t('orderDate')}>{formatDate(purchase.order_date)}</DetailField>
            <DetailField label={t('terms:expectedArrival')}>{formatDate(purchase.expected_arrival_date)}</DetailField>
            <DetailField label={t('lastReceived')}>{formatDate(lastArrivalDate(receipts))}</DetailField>
            <DetailField label={t('terms:createdAt')}>{purchase.created_at ? formatDateTime(purchase.created_at) : null}</DetailField>
            <DetailField label={t('terms:note')} wide>{purchase.note}</DetailField>
          </DetailSection>

          <DetailSection title={t('products')}>
            <ProductLinesView lines={viewLines} quantityLabel={t('quantityKg')} totalLabel={t('total')} showRolls />
          </DetailSection>

          {relatedOrders.length > 0 && (
            <DetailSection title={t('terms:relatedOrders')}>
              <div className="space-y-2">
                {relatedOrders.map((order) => (
                  <div key={order.order_number} className="rounded-md border border-gray-200 p-3 text-sm">
                    <div className="font-medium text-gray-900">{order.order_number}</div>
                    {order.note && <div className="mt-1 text-gray-600">{order.note}</div>}
                  </div>
                ))}
              </div>
            </DetailSection>
          )}

          {receipts.length > 0 && (
            <DetailSection title={t('receivingRecords')}>
              <div className="space-y-2">
                {[...receipts]
                  .sort((a, b) => (a.arrival_date ?? '').localeCompare(b.arrival_date ?? ''))
                  .map((receipt) => (
                    <div
                      key={`${receipt.receipt_number}-${receipt.arrival_date}`}
                      className="flex items-center justify-between rounded-md border border-gray-200 p-3 text-sm"
                    >
                      <span className="font-medium text-gray-900">{receipt.receipt_number ?? '-'}</span>
                      <span className="text-gray-600">{formatDate(receipt.arrival_date) ?? '-'}</span>
                    </div>
                  ))}
              </div>
            </DetailSection>
          )}
        </>
      )}
    </RecordDialog>
  );
};
