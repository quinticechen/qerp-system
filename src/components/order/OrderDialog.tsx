import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { Database } from '@/integrations/supabase/types';
import { EditableOrderItem, toEditableOrderItem, toOrderItemsPayload, useOrderItems } from '@/hooks/useOrderItems';
import { productLabel, useProductOptions } from '@/hooks/useProductOptions';
import { cancelOrder, updateOrder } from '@/lib/api/orders';
import { apiErrorMessage } from '@/lib/api/client';
import { statusLabel, statusOptions } from '@/lib/statusLabels';
import { RecordDialog } from '@/components/common/RecordDialog';
import { DetailSection } from '@/components/common/DetailSection';
import { DetailField } from '@/components/common/DetailField';
import { FormField } from '@/components/common/FormField';
import { CancelRecordButton } from '@/components/common/CancelRecordButton';
import { ProductLinesView } from '@/components/common/ProductLinesView';
import { OrderItemsEditor } from './OrderItemsEditor';
import { useFormat } from '@/hooks/useFormat';

type OrderStatus = Database['public']['Enums']['order_status'];
type PaymentStatus = Database['public']['Enums']['payment_status'];
type ShippingStatus = Database['public']['Enums']['shipping_status'];

// The order fields the dialog shows; the list row has more
export interface OrderRecord {
  id: string;
  organization_id: string;
  order_number: string;
  status: string;
  payment_status: string;
  shipping_status: string;
  note: string | null;
  created_at: string;
  user_id?: string | null;
  cancel_reason?: string | null;
  customers?: { name: string } | null;
}

interface OrderDialogProps {
  // Pass the row from the latest list data so the view shows saved changes
  order: OrderRecord;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canEdit: boolean;
}

const EDITABLE_ORDER_STATUSES: OrderStatus[] = ['pending', 'confirmed', 'factory_ordered', 'completed'];

export const OrderDialog: React.FC<OrderDialogProps> = ({ order, open, onOpenChange, canEdit }) => {
  const { t } = useTranslation(['order', 'terms', 'common']);
  const { formatDate, formatDateTime } = useFormat();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  // Cancelled orders are frozen; nobody can edit them
  const isCancelled = order.status === 'cancelled';
  const [editing, setEditing] = useState(false);
  const [status, setStatus] = useState<OrderStatus>(order.status as OrderStatus);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>(order.payment_status as PaymentStatus);
  const [shippingStatus, setShippingStatus] = useState<ShippingStatus>(order.shipping_status as ShippingStatus);
  const [note, setNote] = useState(order.note || '');
  const [items, setItems] = useState<EditableOrderItem[]>([]);
  const [saveError, setSaveError] = useState<string | null>(null);

  const { data: itemRows } = useOrderItems(order.id, open);
  const { data: products = [] } = useProductOptions(order.organization_id);

  useEffect(() => {
    if (open) setEditing(false);
  }, [open, order.id]);

  const startEditing = () => {
    setStatus(order.status as OrderStatus);
    setPaymentStatus(order.payment_status as PaymentStatus);
    setShippingStatus(order.shipping_status as ShippingStatus);
    setNote(order.note || '');
    setItems((itemRows ?? []).map(toEditableOrderItem));
    setSaveError(null);
    setEditing(true);
  };

  const cancelEditing = () => {
    setSaveError(null);
    setEditing(false);
  };

  // Purchase orders linked to this order and its shippings
  const { data: relatedData } = useQuery({
    queryKey: ['order-related-data', order.id],
    queryFn: async () => {
      const { data: links, error: poError } = await supabase
        .from('purchase_order_relations')
        .select(`
          purchase_orders (
            *,
            factories (name),
            purchase_order_items (
              *,
              products_new (name, color)
            )
          )
        `)
        .eq('order_id', order.id);
      if (poError) throw poError;
      const purchaseOrders = (links ?? []).map((link) => link.purchase_orders).filter((po) => po !== null);

      const { data: shippings, error: shippingError } = await supabase
        .from('shippings')
        .select('*')
        .eq('order_id', order.id);
      if (shippingError) throw shippingError;

      return { purchaseOrders: purchaseOrders || [], shippings: shippings || [] };
    },
    enabled: open,
  });

  // Products already on a live purchase order for this order are locked in the editor
  const purchasedProductIds = useMemo(
    () =>
      new Set<string>(
        (relatedData?.purchaseOrders ?? [])
          .filter((po) => po.status !== 'cancelled')
          .flatMap((po) => (po.purchase_order_items ?? []).map((item) => item.product_id)),
      ),
    [relatedData],
  );

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['orders'] });
    queryClient.invalidateQueries({ queryKey: ['order-items', order.id] });
    queryClient.invalidateQueries({ queryKey: ['order-related-data', order.id] });
    queryClient.invalidateQueries({ queryKey: ['record-audit-logs', order.id] });
  };

  const updateOrderMutation = useMutation({
    mutationFn: async () => {
      // One call saves the lines, statuses and note together; the database checks the lock rules
      await updateOrder(order.organization_id, order.id, {
        status: status as Exclude<OrderStatus, 'cancelled'>,
        payment_status: paymentStatus,
        // The item save recalculates shipping status; only override it when the user changed it here
        ...(shippingStatus !== order.shipping_status ? { shipping_status: shippingStatus } : {}),
        note,
        items: toOrderItemsPayload(items),
      });
    },
    onSuccess: () => {
      toast({ title: t('terms:success'), description: t('updated') });
      refresh();
      setEditing(false);
    },
    onError: (error: Error) => setSaveError(apiErrorMessage(error, t('updateError'))),
  });

  // Cancelling is refused once the order has shipments or live purchase orders
  const cancelOrderMutation = useMutation({
    mutationFn: (reason: string) => cancelOrder(order.organization_id, order.id, reason),
    onSuccess: () => {
      toast({ title: t('terms:success'), description: t('cancelled', { number: order.order_number }) });
      refresh();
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
    updateOrderMutation.mutate();
  };

  const productName = (productId: string) => {
    const product = products.find((option) => option.id === productId);
    return product ? productLabel(product) : '';
  };

  const viewLines = (itemRows ?? []).map((row) => ({
    key: row.id,
    product: productName(row.product_id),
    quantity: Number(row.quantity),
    unitPrice: Number(row.unit_price),
    notes: Number(row.shipped_quantity) > 0 ? [t('terms:shippedKg', { amount: Number(row.shipped_quantity) })] : [],
  }));

  return (
    <RecordDialog
      open={open}
      onOpenChange={onOpenChange}
      mode={editing ? 'edit' : 'view'}
      title={editing ? t('edit') : t('details')}
      description={t('number', { number: order.order_number })}
      size="xl"
      history={{ recordId: order.id, creation: { tableName: 'orders', createdBy: order.user_id ?? null, createdAt: order.created_at } }}
      onEdit={canEdit && !isCancelled ? startEditing : undefined}
      onCancelEdit={cancelEditing}
      onSubmit={handleSubmit}
      submitting={updateOrderMutation.isPending}
      error={saveError}
      editActions={
        <CancelRecordButton
          label={t('cancel')}
          subject={order.order_number}
          description={t('cancelHint')}
          pending={cancelOrderMutation.isPending}
          onConfirm={(reason) => cancelOrderMutation.mutateAsync(reason).catch(() => undefined)}
        />
      }
    >
      {isCancelled && (
        <p className="rounded-md border border-gray-200 bg-gray-50 p-3 text-sm text-gray-700">
          {t('cancelledNotice', { reason: order.cancel_reason ? t('terms:cancelReason', { reason: order.cancel_reason }) : '' })}
        </p>
      )}

      {editing ? (
        <>
          <DetailSection title={t('terms:basicInfo')} fields>
            <DetailField label={t('terms:customer')}>{order.customers?.name}</DetailField>
            <DetailField label={t('terms:createdAt')}>{formatDateTime(order.created_at)}</DetailField>
          </DetailSection>

          <DetailSection title={t('terms:status')}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField label={t('orderStatus')} htmlFor="order-status">
                <Select value={status} onValueChange={(value: OrderStatus) => setStatus(value)}>
                  <SelectTrigger id="order-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EDITABLE_ORDER_STATUSES.map((value) => (
                      <SelectItem key={value} value={value}>
                        {statusLabel('order', value)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
              <FormField label={t('paymentStatus')} htmlFor="order-payment-status">
                <Select value={paymentStatus} onValueChange={(value: PaymentStatus) => setPaymentStatus(value)}>
                  <SelectTrigger id="order-payment-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {statusOptions('payment').map(({ value, label }) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
              <FormField label={t('shippingStatus')} htmlFor="order-shipping-status">
                <Select value={shippingStatus} onValueChange={(value: ShippingStatus) => setShippingStatus(value)}>
                  <SelectTrigger id="order-shipping-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {statusOptions('orderShipping').map(({ value, label }) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
            </div>
          </DetailSection>

          <DetailSection title={t('products')}>
            <OrderItemsEditor items={items} onChange={setItems} products={products} purchasedProductIds={purchasedProductIds} />
          </DetailSection>

          <FormField label={t('note')} htmlFor="order-note">
            <Textarea id="order-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('notePlaceholder')} />
          </FormField>
        </>
      ) : (
        <>
          <DetailSection title={t('terms:basicInfo')} fields>
            <DetailField label={t('terms:customer')}>{order.customers?.name}</DetailField>
            <DetailField label={t('orderStatus')}>{statusLabel('order', order.status)}</DetailField>
            <DetailField label={t('paymentStatus')}>{statusLabel('payment', order.payment_status)}</DetailField>
            <DetailField label={t('shippingStatus')}>{statusLabel('orderShipping', order.shipping_status)}</DetailField>
            <DetailField label={t('terms:createdAt')}>{formatDateTime(order.created_at)}</DetailField>
            <DetailField label={t('note')} wide>{order.note}</DetailField>
          </DetailSection>

          <DetailSection title={t('products')}>
            <ProductLinesView lines={viewLines} quantityLabel={t('quantityKg')} totalLabel={t('total')} />
          </DetailSection>

          {relatedData && relatedData.purchaseOrders.length > 0 && (
            <DetailSection title={t('relatedPurchases')}>
              <div className="space-y-2">
                {relatedData.purchaseOrders.map((po) => (
                  <div key={po.id} className="flex items-center justify-between rounded-md border border-gray-200 p-3 text-sm">
                    <div>
                      <div className="font-medium text-gray-900">{po.po_number}</div>
                      <div className="text-gray-600">{t('factoryName', { name: po.factories?.name ?? '-' })}</div>
                    </div>
                    <div className="text-right">
                      <Badge variant="outline">{statusLabel('purchase', po.status)}</Badge>
                      <div className="mt-1 text-xs text-gray-500">{formatDate(po.order_date)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </DetailSection>
          )}

          {relatedData && relatedData.shippings.length > 0 && (
            <DetailSection title={t('shipments')}>
              <div className="space-y-2">
                {relatedData.shippings.map((shipping) => (
                  <div key={shipping.id} className="flex items-center justify-between rounded-md border border-gray-200 p-3 text-sm">
                    <div>
                      <div className="font-medium text-gray-900">{shipping.shipping_number}</div>
                      <div className="text-gray-600">
                        {t('shipmentSummary', { amount: shipping.total_shipped_quantity, count: shipping.total_shipped_rolls })}
                        {shipping.status === 'cancelled' && t('shipmentCancelled')}
                      </div>
                    </div>
                    <div className="text-xs text-gray-500">{formatDate(shipping.shipping_date)}</div>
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
