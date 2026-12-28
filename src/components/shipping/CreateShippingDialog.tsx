import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { RecordDialog } from '@/components/common/RecordDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Check, ChevronsUpDown, Plus, Trash } from 'lucide-react';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useCurrentOrganization } from '@/hooks/useCurrentOrganization';
import { todayInTaiwan } from '@/lib/dates';
import { createShipping } from '@/lib/api/shipping';
import { apiErrorMessage } from '@/lib/api/client';
import { NumberInput } from '@/components/common/NumberInput';
import { qualityLabel } from '@/lib/fabricQuality';

interface CreateShippingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (shipping: any) => void;
}

interface OrderProduct {
  id: string;
  product_id: string;
  quantity: number;
  shipped_quantity: number;
  products_new: {
    name: string;
    color?: string;
    color_code?: string;
  };
}

interface ShippingRoll {
  inventory_roll_id: string;
  shipped_quantity: number;
}

interface ShippingItem {
  order_product_id: string;
  rolls: ShippingRoll[];
}

export const CreateShippingDialog: React.FC<CreateShippingDialogProps> = ({
  open,
  onOpenChange,
  onSuccess,
}) => {
  const { t } = useTranslation(['shipping', 'terms', 'common']);
  const rollOptionLabel = (roll: { quality: string; current_quantity: number; roll_number: string }) =>
    t('create.rollOption', { quality: qualityLabel(roll.quality), amount: roll.current_quantity, number: roll.roll_number });
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { organizationId } = useCurrentOrganization();
  
  const [customerId, setCustomerId] = useState('');
  const [orderId, setOrderId] = useState('');
  const [shippingDate, setShippingDate] = useState(todayInTaiwan());
  const [note, setNote] = useState('');
  const [selectedItems, setSelectedItems] = useState<ShippingItem[]>([]);
  
  // UI state for popovers
  const [customerOpen, setCustomerOpen] = useState(false);
  const [orderOpen, setOrderOpen] = useState(false);
  const [rollSelectors, setRollSelectors] = useState<{[key: string]: boolean}>({});
  
  // Validation errors
  const [validationErrors, setValidationErrors] = useState<{
    customerId?: string;
    orderId?: string;
    selectedItems?: string;
    shippingItems?: { [key: string]: { rolls?: string; quantities?: string } };
  }>({});

  // 獲取客戶
  const { data: customers } = useQuery({
    queryKey: ['customers', organizationId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('customers')
        .select('id, name')
        .eq('organization_id', organizationId)
        .order('name');
      
      if (error) throw error;
      return data;
    },
    enabled: !!organizationId
  });

  // 獲取選中客戶的訂單
  const { data: orders } = useQuery({
    queryKey: ['orders', customerId],
    queryFn: async () => {
      if (!customerId) return [];
      
      const { data, error } = await supabase
        .from('orders')
        .select('id, order_number')
        .eq('customer_id', customerId)
        .neq('status', 'cancelled')
        .in('shipping_status', ['not_started', 'partial_shipped'])
        .order('order_number');
      
      if (error) throw error;
      return data;
    },
    enabled: !!customerId
  });

  // 獲取選中訂單的產品項目
  const { data: orderProducts } = useQuery({
    queryKey: ['order-products', orderId],
    queryFn: async () => {
      if (!orderId) return [];
      
      const { data, error } = await supabase
        .from('order_products')
        .select(`
          id,
          product_id,
          quantity,
          shipped_quantity,
          products_new (name, color, color_code)
        `)
        .eq('order_id', orderId)
        .neq('status', 'shipped');
      
      if (error) throw error;
      return data as OrderProduct[];
    },
    enabled: !!orderId
  });

  // 獲取所有可用的庫存布卷（只有在有訂單產品時才查詢）
  const { data: availableRolls } = useQuery({
    queryKey: ['available-rolls', orderId],
    queryFn: async () => {
      if (!orderId || !orderProducts || orderProducts.length === 0) return [];
      
      const productIds = orderProducts.map(op => op.product_id);

      const { data, error } = await supabase
        .from('inventory_rolls')
        .select(`
          id,
          roll_number,
          current_quantity,
          quality,
          product_id,
          products_new (name, color, color_code)
        `)
        .in('product_id', productIds)
        .eq('is_allocated', false)
        .gt('current_quantity', 0)
        .order('roll_number');
      
      if (error) throw error;
      return data;
    },
    enabled: !!orderId && !!orderProducts && orderProducts.length > 0
  });

  const createShippingMutation = useMutation({
    mutationFn: async (shippingData: {
      customer_id: string;
      order_id: string;
      shipping_date: string;
      note?: string;
      items: ShippingItem[];
    }) => {
      if (!organizationId) throw new Error(t('terms:selectOrganization'));

      // One call writes the shipping and its rolls, takes the stock and updates the order's progress
      const result = await createShipping(organizationId, {
        orderId: shippingData.order_id,
        shippingDate: shippingData.shipping_date,
        note: shippingData.note,
        items: shippingData.items.flatMap((item) => item.rolls),
      });

      // 重新查詢完整的出貨單數據包含所有關聯
      const { data: completeShipping, error: queryError } = await supabase
        .from('shippings')
        .select(`
          *,
          customers (name),
          orders (order_number, note),
          shipping_items (
            id,
            shipped_quantity,
            inventory_rolls (
              roll_number,
              products_new (name, color, color_code)
            )
          )
        `)
        .eq('id', result.id!)
        .single();

      if (queryError) throw queryError;
      return completeShipping;
    },
    onSuccess: (shipping) => {
      toast({
        title: t('terms:success'),
        description: t('created', { number: shipping.shipping_number }),
      });
      queryClient.invalidateQueries({ queryKey: ['shippings'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-rolls'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      ['available-rolls', 'shippable-rolls', 'order-products', 'inventoryRolls', 'inventory-summary', 'inventory-summary-enhanced', 'product-rolls']
        .forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
      onOpenChange(false);
      resetForm();
      
      // 調用成功回調來打開新創建的出貨單預覽
      if (onSuccess) {
        onSuccess(shipping);
      }
    },
    onError: (error) => {
      console.error('Error creating shipping:', error);
      toast({
        title: t('terms:error'),
        description: apiErrorMessage(error, t('createError')),
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setCustomerId('');
    setOrderId('');
    setShippingDate(todayInTaiwan());
    setNote('');
    setSelectedItems([]);
    setRollSelectors({});
  };

  const toggleProductSelection = (orderProduct: OrderProduct, checked: boolean) => {
    if (checked) {
      const remainingQuantity = orderProduct.quantity - (orderProduct.shipped_quantity || 0);
      setSelectedItems(prev => [...prev, {
        order_product_id: orderProduct.id,
        rolls: [{
          inventory_roll_id: '',
          shipped_quantity: remainingQuantity
        }]
      }]);
    } else {
      setSelectedItems(prev => prev.filter(i => i.order_product_id !== orderProduct.id));
    }
  };

  const addRollToItem = (orderProductId: string) => {
    setSelectedItems(prev => prev.map(item => 
      item.order_product_id === orderProductId 
        ? { ...item, rolls: [...item.rolls, { inventory_roll_id: '', shipped_quantity: 0 }] }
        : item
    ));
  };

  const removeRollFromItem = (orderProductId: string, rollIndex: number) => {
    setSelectedItems(prev => prev.map(item => 
      item.order_product_id === orderProductId 
        ? { ...item, rolls: item.rolls.filter((_, index) => index !== rollIndex) }
        : item
    ));
  };

  const updateRollSelection = (orderProductId: string, rollIndex: number, rollId: string) => {
    setSelectedItems(prev => prev.map(item => 
      item.order_product_id === orderProductId 
        ? { 
            ...item, 
            rolls: item.rolls.map((roll, index) => 
              index === rollIndex ? { ...roll, inventory_roll_id: rollId } : roll
            )
          }
        : item
    ));
  };

  const updateRollQuantity = (orderProductId: string, rollIndex: number, quantity: number) => {
    setSelectedItems(prev => prev.map(item => 
      item.order_product_id === orderProductId 
        ? { 
            ...item, 
            rolls: item.rolls.map((roll, index) => 
              index === rollIndex ? { ...roll, shipped_quantity: quantity } : roll
            )
          }
        : item
    ));
  };

  const getAvailableRollsForProduct = (productId: string) => {
    return availableRolls?.filter(roll => roll.product_id === productId) || [];
  };

  const getProductStockInfo = (productId: string) => {
    const productRolls = getAvailableRollsForProduct(productId);
    const totalStock = productRolls.reduce((sum, roll) => sum + roll.current_quantity, 0);
    const totalRolls = productRolls.length;
    return { totalStock, totalRolls };
  };

  const handleSubmit = () => {
    const errors: typeof validationErrors = {};
    const shippingItemErrors: { [key: string]: { rolls?: string; quantities?: string } } = {};
    
    if (!customerId) {
      errors.customerId = t('terms:missingCustomer');
    }
    
    if (!orderId) {
      errors.orderId = t('create.missingOrder');
    }

    // 檢查是否有選擇任何產品
    if (selectedItems.length === 0) {
      errors.selectedItems = t('create.missingProducts');
      setValidationErrors({ ...errors, shippingItems: shippingItemErrors });
      return;
    }

    // 詳細驗證每個選擇的項目
    let hasValidItems = false;
    selectedItems.forEach((item, index) => {
      const itemErrors: { rolls?: string; quantities?: string } = {};
      
      // 檢查是否有選擇卷數
      const validRolls = item.rolls.filter(roll => roll.inventory_roll_id);
      if (validRolls.length === 0) {
        itemErrors.rolls = t('create.missingRolls');
      }
      
      // 檢查每個卷數是否有輸入出貨數量
      const hasValidQuantities = item.rolls.some(roll => 
        roll.inventory_roll_id && roll.shipped_quantity > 0
      );
      
      if (validRolls.length > 0 && !hasValidQuantities) {
        itemErrors.quantities = t('create.missingQuantity');
      }
      
      if (Object.keys(itemErrors).length > 0) {
        shippingItemErrors[item.order_product_id] = itemErrors;
      } else {
        hasValidItems = true;
      }
    });

    if (!hasValidItems) {
      errors.selectedItems = t('create.missingItems');
    }

    if (Object.keys(errors).length > 0 || Object.keys(shippingItemErrors).length > 0) {
      setValidationErrors({ ...errors, shippingItems: shippingItemErrors });
      return;
    }

    // 只包含有效的項目
    const validItems = selectedItems.filter(item => 
      item.rolls.some(roll => roll.inventory_roll_id && roll.shipped_quantity > 0)
    );

    setValidationErrors({});
    createShippingMutation.mutate({
      customer_id: customerId,
      order_id: orderId,
      shipping_date: shippingDate,
      note: note || undefined,
      items: validItems
    });
  };

  const selectedCustomer = customers?.find(c => c.id === customerId);
  const selectedOrder = orders?.find(o => o.id === orderId);

  return (
    <RecordDialog
      open={open}
      onOpenChange={onOpenChange}
      mode="create"
      title={t('new')}
      description={t('create.description')}
      size="2xl"
      onSubmit={handleSubmit}
      submitting={createShippingMutation.isPending}
      submitLabel={t('create.submit')}
    >

        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 客戶選擇 */}
            <div className="space-y-2">
              <Label className="text-gray-800">{t('terms:customerRequired')}</Label>
              <Popover open={customerOpen} onOpenChange={setCustomerOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox" aria-label={t('terms:customerRequired')}
                    className={cn(
                      "w-full justify-between border-gray-300 text-gray-900 hover:bg-gray-50",
                      validationErrors.customerId && "border-red-500"
                    )}
                  >
                    <span className="truncate">
                      {selectedCustomer ? selectedCustomer.name : t('terms:selectCustomer')}
                    </span>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[--radix-popover-trigger-width] p-0 bg-white shadow-lg border border-gray-200 z-50">
                  <Command>
                    <CommandInput placeholder={t('terms:searchCustomer')} className="h-9" />
                    <CommandList>
                      <CommandEmpty>{t('create.customerEmpty')}</CommandEmpty>
                      <CommandGroup>
                        {customers?.map((customer) => (
                          <CommandItem
                            key={customer.id}
                            value={customer.name}
                            onSelect={() => {
                              setCustomerId(customer.id);
                              setOrderId('');
                              setSelectedItems([]);
                              setCustomerOpen(false);
                              setValidationErrors(prev => ({ ...prev, customerId: undefined }));
                            }}
                            className="cursor-pointer"
                          >
                            <span className="flex-1">{customer.name}</span>
                            <Check
                              className={cn(
                                "ml-auto h-4 w-4",
                                customerId === customer.id ? "opacity-100" : "opacity-0"
                              )}
                            />
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
              {validationErrors.customerId && (
                <p className="text-sm text-red-600">{validationErrors.customerId}</p>
              )}
            </div>

            {/* 訂單選擇 */}
            <div className="space-y-2">
              <Label className="text-gray-800">{t('create.orderRequired')}</Label>
              <Popover open={orderOpen} onOpenChange={setOrderOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox" aria-label={t('create.orderRequired')}
                    disabled={!customerId}
                    className={cn(
                      "w-full justify-between border-gray-300 text-gray-900 hover:bg-gray-50 disabled:opacity-50",
                      validationErrors.orderId && "border-red-500"
                    )}
                  >
                    <span className="truncate">
                      {selectedOrder ? selectedOrder.order_number : t('create.selectOrder')}
                    </span>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[--radix-popover-trigger-width] p-0 bg-white shadow-lg border border-gray-200 z-50">
                  <Command>
                    <CommandInput placeholder={t('create.searchOrder')} className="h-9" />
                    <CommandList>
                      <CommandEmpty>{t('create.orderEmpty')}</CommandEmpty>
                      <CommandGroup>
                        {orders?.map((order) => (
                          <CommandItem
                            key={order.id}
                            value={order.order_number}
                            onSelect={() => {
                              setOrderId(order.id);
                              setSelectedItems([]);
                              setOrderOpen(false);
                              setValidationErrors(prev => ({ ...prev, orderId: undefined }));
                            }}
                            className="cursor-pointer"
                          >
                            <span className="flex-1">{order.order_number}</span>
                            <Check
                              className={cn(
                                "ml-auto h-4 w-4",
                                orderId === order.id ? "opacity-100" : "opacity-0"
                              )}
                            />
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
              {validationErrors.orderId && (
                <p className="text-sm text-red-600">{validationErrors.orderId}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label className="text-gray-800">{t('create.dateRequired')}</Label>
              <Input aria-label={t('create.dateRequired')}
                type="date"
                value={shippingDate}
                onChange={(e) => setShippingDate(e.target.value)}
                className="border-gray-300 text-gray-900 focus:border-blue-500 focus:ring-blue-500"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-gray-800">{t('terms:note')}</Label>
              <Textarea aria-label={t('terms:note')}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t('terms:notePlaceholder')}
                className="border-gray-300 text-gray-900 focus:border-blue-500 focus:ring-blue-500"
              />
            </div>
          </div>

          {orderProducts && orderProducts.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-gray-900">{t('create.items')}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {orderProducts.map((product) => {
                  const isSelected = selectedItems.some(si => si.order_product_id === product.id);
                  const selectedItem = selectedItems.find(si => si.order_product_id === product.id);
                  const remainingQuantity = product.quantity - (product.shipped_quantity || 0);
                  const availableRollsForProduct = getAvailableRollsForProduct(product.product_id);
                  const { totalStock, totalRolls } = getProductStockInfo(product.product_id);

                  return (
                    <div key={product.id} className="border border-gray-200 rounded p-4 space-y-3">
                      <div className="flex items-center space-x-3">
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={(checked) => toggleProductSelection(product, checked as boolean)}
                          className="border-gray-400 data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                        />
                          <div className="flex-1">
                            <div>
                              <h4 className="font-medium text-gray-900">
                                {product.products_new.name}
                              </h4>
                              <p className="text-sm text-gray-600">
                                {product.products_new.color && t('create.color', { color: product.products_new.color })}
                                {product.products_new.color_code && ` (${product.products_new.color_code})`}
                              </p>
                            </div>
                          <p className="text-sm text-gray-600 mt-1">
                            {t('create.quantities', { ordered: product.quantity, shipped: product.shipped_quantity || 0, outstanding: remainingQuantity })}
                          </p>
                          <p className="text-sm text-blue-600 mt-1">
                            {t('create.stock', { amount: totalStock, count: totalRolls })}
                          </p>
                        </div>
                      </div>

                      {isSelected && selectedItem && (
                        <div className="pl-6 space-y-3">
                          <div className="flex justify-between items-center">
                            <Label className="text-gray-800">{t('selectRoll')}</Label>
                            {availableRollsForProduct.length > 0 && (
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => addRollToItem(product.id)}
                                className="border-gray-300 text-gray-700 hover:bg-gray-50" size="icon" aria-label={t('addRoll')} title={t('addRoll')}>
                                <Plus className="h-4 w-4" />
                              </Button>
                            )}
                          </div>

                           {availableRollsForProduct.length === 0 ? (
                            <p className="text-sm text-red-600">{t('create.noStock')}</p>
                          ) : (
                            <>
                              {validationErrors.shippingItems?.[product.id]?.rolls && (
                                <p className="text-sm text-red-600 mb-2">{validationErrors.shippingItems[product.id].rolls}</p>
                              )}
                              {validationErrors.shippingItems?.[product.id]?.quantities && (
                                <p className="text-sm text-red-600 mb-2">{validationErrors.shippingItems[product.id].quantities}</p>
                              )}
                              {selectedItem.rolls.map((roll, rollIndex) => {
                              const rollSelectorKey = `${product.id}-${rollIndex}`;
                              const selectedRoll = availableRollsForProduct.find(r => r.id === roll.inventory_roll_id);
                              const maxQuantity = selectedRoll ? selectedRoll.current_quantity : 0;
                              const showQuantityValidation = selectedRoll && roll.shipped_quantity > 0;
                              
                              return (
                                <div key={rollIndex} className="grid grid-cols-1 md:grid-cols-3 gap-4 p-3 border border-gray-100 rounded">
                                  <div className="space-y-2">
                                    <Label className="text-gray-800">{t('selectRoll')}</Label>
                                    <Popover 
                                      open={rollSelectors[rollSelectorKey] || false} 
                                      onOpenChange={(open) => setRollSelectors(prev => ({...prev, [rollSelectorKey]: open}))}
                                    >
                                      <PopoverTrigger asChild>
                                        <Button
                                          variant="outline"
                                          role="combobox" aria-label={t('selectRoll')}
                                          className="w-full justify-between border-gray-300 text-gray-900 hover:bg-gray-50"
                                        >
                                          <span className="truncate">
                                            {selectedRoll ? 
                                              rollOptionLabel(selectedRoll) 
                                              : t('selectRoll')
                                            }
                                          </span>
                                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                        </Button>
                                      </PopoverTrigger>
                                      <PopoverContent className="w-[--radix-popover-trigger-width] p-0 bg-white shadow-lg border border-gray-200 z-50">
                                        <Command>
                                          <CommandInput placeholder={t('create.searchRoll')} className="h-9" />
                                          <ScrollArea className="max-h-60">
                                            <CommandList>
                                              <CommandEmpty>{t('create.rollEmpty')}</CommandEmpty>
                                              <CommandGroup>
                                                {availableRollsForProduct.map((availableRoll) => (
                                                  <CommandItem
                                                    key={availableRoll.id}
                                                    value={`${availableRoll.quality} ${availableRoll.current_quantity} ${availableRoll.roll_number}`}
                                                    onSelect={() => {
                                                      updateRollSelection(product.id, rollIndex, availableRoll.id);
                                                      setRollSelectors(prev => ({...prev, [rollSelectorKey]: false}));
                                                    }}
                                                    className="cursor-pointer"
                                                  >
                                                    <div className="flex-1">
                                                      <div className="font-medium">
                                                        {rollOptionLabel(availableRoll)}
                                                      </div>
                                                    </div>
                                                    <Check
                                                      className={cn(
                                                        "ml-auto h-4 w-4",
                                                        roll.inventory_roll_id === availableRoll.id ? "opacity-100" : "opacity-0"
                                                      )}
                                                    />
                                                  </CommandItem>
                                                ))}
                                              </CommandGroup>
                                            </CommandList>
                                          </ScrollArea>
                                        </Command>
                                      </PopoverContent>
                                    </Popover>
                                  </div>

                                  <div className="space-y-2">
                                    <Label className="text-gray-800">
                                      {t('create.quantityKg')}
                                      {selectedRoll && (
                                        <span className="text-xs text-gray-500 ml-1">
                                          {t('create.maxKg', { amount: selectedRoll.current_quantity })}
                                        </span>
                                      )}
                                    </Label>
                                    <NumberInput aria-label={t('create.quantityKg')}
                                      value={roll.shipped_quantity}
                                      onValueChange={(text) => {
                                        const inputValue = parseFloat(text) || 0;
                                        const validValue = Math.min(inputValue, maxQuantity);
                                        updateRollQuantity(product.id, rollIndex, validValue);
                                      }}
                                      className="border-gray-300 text-gray-900 focus:border-blue-500 focus:ring-blue-500"
                                    />
                                    {showQuantityValidation && roll.shipped_quantity > maxQuantity && (
                                      <p className="text-xs text-red-600">
                                        {t('create.overStock', { amount: maxQuantity })}
                                      </p>
                                    )}
                                  </div>

                                  <div className="flex items-end">
                                    {selectedItem.rolls.length > 1 && (
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => removeRollFromItem(product.id, rollIndex)}
                                        className="text-red-600 hover:text-red-800 border-red-300 hover:bg-red-50"
                                      >
                                        <Trash className="h-4 w-4" />
                                      </Button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}

          {validationErrors.selectedItems && (
            <div className="text-sm text-red-600 mt-2">
              {validationErrors.selectedItems}
            </div>
          )}
        </div>

    </RecordDialog>
  );
};
