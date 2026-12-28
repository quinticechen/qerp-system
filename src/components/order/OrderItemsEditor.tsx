import React from 'react';
import { useTranslation } from 'react-i18next';
import { LineItemLock, ProductLineItemsEditor } from '@/components/common/ProductLineItemsEditor';
import { EditableOrderItem, newOrderItem } from '@/hooks/useOrderItems';
import { ProductOption } from '@/hooks/useProductOptions';

interface OrderItemsEditorProps {
  items: EditableOrderItem[];
  onChange: (items: EditableOrderItem[]) => void;
  products: ProductOption[];
  // Products already on a purchase order for this order; their lines cannot be removed or switched
  purchasedProductIds: Set<string>;
}

export const OrderItemsEditor = ({ items, onChange, products, purchasedProductIds }: OrderItemsEditorProps) => {
  const { t } = useTranslation(['order', 'terms', 'common']);
  const getLock = (item: EditableOrderItem): LineItemLock => {
    const reasons: string[] = [];
    if (item.shipped_quantity > 0) reasons.push(t('terms:shippedKg', { amount: item.shipped_quantity }));
    if (item.id && purchasedProductIds.has(item.product_id)) reasons.push(t('purchased'));
    return { reasons, minQuantity: item.shipped_quantity };
  };

  return (
    <ProductLineItemsEditor
      items={items}
      onChange={onChange}
      products={products}
      createItem={newOrderItem}
      getLock={getLock}
      quantityLabel={t('quantityKg')}
      totalLabel={t('total')}
    />
  );
};
