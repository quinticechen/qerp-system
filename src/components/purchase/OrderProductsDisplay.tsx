
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Label } from '@/components/ui/label';
import { OrderProduct, InventoryInfo } from './types';

interface OrderProductsDisplayProps {
  orderProducts?: OrderProduct[];
  getInventoryInfo: (productId: string) => InventoryInfo | undefined;
}

export const OrderProductsDisplay: React.FC<OrderProductsDisplayProps> = ({
  orderProducts,
  getInventoryInfo,
}) => {
  const { t } = useTranslation('purchase');
  if (!orderProducts || orderProducts.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2">
      <Label className="text-gray-800">{t('form.orderProducts')}</Label>
      <div>
        <div className="space-y-3">
          {orderProducts.map((orderProduct) => {
            const inventory = getInventoryInfo(orderProduct.products_new.id);
            
            return (
              <div key={orderProduct.id} className="border border-gray-200 rounded p-3">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <div className="font-medium text-gray-900">
                      {orderProduct.products_new.name}
                    </div>
                    <div className="text-sm text-gray-600">
                      {orderProduct.products_new.color && (
                        <span>
                          {orderProduct.products_new.color} 
                          {orderProduct.products_new.color_code ? ` (${orderProduct.products_new.color_code})` : ''}
                        </span>
                      )}
                    </div>
                    <div className="text-sm text-gray-500">
                      {t('form.orderLabel', { number: orderProduct.orders.order_number })}
                    </div>
                  </div>
                  
                  <div>
                    <div className="text-sm text-gray-600">{t('form.orderQuantity')}</div>
                    <div className="font-medium text-gray-900">{orderProduct.quantity} kg</div>
                  </div>
                  
                  <div>
                    <div className="text-sm text-gray-600">{t('form.stockInfo')}</div>
                    {inventory ? (
                      <div className="text-sm">
                        <div>{t('form.totalStock', { amount: inventory.total_stock.toFixed(2) })}</div>
                        <div className="text-xs text-gray-500">
                          A:{inventory.a_grade_stock.toFixed(2)} B:{inventory.b_grade_stock.toFixed(2)} 
                          C:{inventory.c_grade_stock.toFixed(2)} D:{inventory.d_grade_stock.toFixed(2)}
                        </div>
                      </div>
                    ) : (
                      <div className="text-sm text-red-600">{t('form.noStock')}</div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
