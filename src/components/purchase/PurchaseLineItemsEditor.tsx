import React from 'react';
import { useTranslation } from 'react-i18next';
import i18n from '@/i18n';
import { LineItemLock, ProductLineItemsEditor } from '@/components/common/ProductLineItemsEditor';
import { EditablePurchaseOrderItem, newPurchaseOrderItem } from '@/hooks/usePurchaseOrderItems';
import { ProductOption } from '@/hooks/useProductOptions';

interface PurchaseLineItemsEditorProps {
  items: EditablePurchaseOrderItem[];
  onChange: (items: EditablePurchaseOrderItem[]) => void;
  products: ProductOption[];
}

const getLock = (item: EditablePurchaseOrderItem): LineItemLock => ({
  reasons: item.received_quantity > 0 ? [i18n.t('terms:receivedKg', { amount: item.received_quantity })] : [],
  minQuantity: item.received_quantity,
});

export const PurchaseLineItemsEditor = ({ items, onChange, products }: PurchaseLineItemsEditorProps) => {
  const { t } = useTranslation('purchase');
  return (
    <ProductLineItemsEditor
      items={items}
      onChange={onChange}
      products={products}
      createItem={newPurchaseOrderItem}
      getLock={getLock}
      quantityLabel={t('quantityKg')}
      totalLabel={t('total')}
      showRolls
    />
  );
};
