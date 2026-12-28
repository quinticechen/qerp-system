import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { RecordDialog } from '@/components/common/RecordDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Checkbox } from '@/components/ui/checkbox';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Plus, Trash2, Check, ChevronsUpDown, AlertTriangle } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useCurrentOrganization } from '@/hooks/useCurrentOrganization';
import { todayInTaiwan } from '@/lib/dates';
import { receiveInventory } from '@/lib/api/inventory';
import { apiErrorMessage } from '@/lib/api/client';
import { NumberInput } from '@/components/common/NumberInput';
import { qualityOptions } from '@/lib/fabricQuality';

interface CreateInventoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInventoryCreated?: (inventoryId: string) => void;
}

interface PurchaseOrderItem {
  id: string;
  product_id: string;
  ordered_quantity: number;
  received_quantity: number;
  products_new: {
    name: string;
    color?: string;
    color_code?: string;
  };
}

interface InventoryRoll {
  productId: string;
  quantity: number;
  quality: 'A' | 'B' | 'C' | 'D' | 'defective';
  warehouseId: string;
  shelf?: string;
}

interface SelectedProduct {
  orderItemId: string;
  productId: string;
  rolls: InventoryRoll[];
}

export const CreateInventoryDialog: React.FC<CreateInventoryDialogProps> = ({
  open,
  onOpenChange,
  onInventoryCreated,
}) => {
  const { t } = useTranslation(['inventory', 'terms', 'common']);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { organizationId, hasOrganization } = useCurrentOrganization();
  
  const [selectedPurchaseOrderId, setSelectedPurchaseOrderId] = useState('');
  const [arrivalDate, setArrivalDate] = useState(todayInTaiwan());
  const [note, setNote] = useState('');
  const [selectedProducts, setSelectedProducts] = useState<SelectedProduct[]>([]);
  const [purchaseOrderSearchOpen, setPurchaseOrderSearchOpen] = useState(false);
  const [showWeightWarning, setShowWeightWarning] = useState(false);
  const [forceCreateInventory, setForceCreateInventory] = useState(false);
  const [errors, setErrors] = useState<{[key: string]: string}>({});

  const { data: purchaseOrders, isLoading: isPurchaseOrdersLoading } = useQuery({
    queryKey: ['purchase-orders-for-inventory', organizationId],
    queryFn: async () => {
      if (!organizationId) {
        console.log('No organization ID available for purchase orders');
        return [];
      }

      console.log('Fetching purchase orders for organization:', organizationId);
      const { data: allPurchaseOrders, error } = await supabase
        .from('purchase_orders')
        .select(`
          id,
          po_number,
          factory_id,
          status,
          organization_id,
          factories (name),
          purchase_order_items (
            id,
            product_id,
            ordered_quantity,
            received_quantity,
            status,
            products_new (name, color, color_code)
          )
        `)
        .eq('organization_id', organizationId)
        .neq('status', 'cancelled')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching purchase orders:', error);
        throw error;
      }
      
      if (!allPurchaseOrders) return [];

      return allPurchaseOrders.filter(po => {
        return po.purchase_order_items?.some(item => {
          const remaining = item.ordered_quantity - (item.received_quantity || 0);
          return remaining > 0;
        });
      });
    },
    enabled: hasOrganization
  });

  const { data: warehouses } = useQuery({
    queryKey: ['warehouses', organizationId],
    queryFn: async () => {
      if (!organizationId) {
        console.log('No organization ID available for warehouses');
        return [];
      }

      console.log('Fetching warehouses for organization:', organizationId);
      const { data, error } = await supabase
        .from('warehouses')
        .select('*')
        .eq('organization_id', organizationId)
        // Disabled shelves cannot receive new rolls
        .eq('is_active', true)
        .order('name');
        
      if (error) {
        console.error('Error fetching warehouses:', error);
        throw error;
      }
      return data || [];
    },
    enabled: hasOrganization
  });

  const selectedPurchaseOrder = purchaseOrders?.find(po => po.id === selectedPurchaseOrderId);

  const checkWeightExceedsOrdered = () => {
    const purchaseOrder = purchaseOrders?.find(po => po.id === selectedPurchaseOrderId);
    if (!purchaseOrder) return false;

    for (const selectedProduct of selectedProducts) {
      const orderItem = purchaseOrder.purchase_order_items?.find(item => item.id === selectedProduct.orderItemId);
      if (!orderItem) continue;

      const totalRollWeight = selectedProduct.rolls.reduce((sum, roll) => sum + roll.quantity, 0);
      const remainingQuantity = orderItem.ordered_quantity - (orderItem.received_quantity || 0);
      
      if (totalRollWeight > remainingQuantity) {
        return true;
      }
    }
    return false;
  };

  const toggleProductSelection = (orderItem: PurchaseOrderItem, checked: boolean) => {
    if (checked) {
      const remainingQuantity = orderItem.ordered_quantity - (orderItem.received_quantity || 0);
      setSelectedProducts(prev => [...prev, {
        orderItemId: orderItem.id,
        productId: orderItem.product_id,
        rolls: [{
          productId: orderItem.product_id,
          quantity: remainingQuantity,
          quality: 'A',
          warehouseId: '',
          shelf: ''
        }]
      }]);
    } else {
      setSelectedProducts(prev => prev.filter(p => p.orderItemId !== orderItem.id));
    }
  };

  const addRollToProduct = (orderItemId: string, productId: string) => {
    setSelectedProducts(prev => prev.map(product => 
      product.orderItemId === orderItemId 
        ? { 
            ...product, 
            rolls: [...product.rolls, {
              productId,
              quantity: 0,
              quality: 'A',
              warehouseId: '',
              shelf: ''
            }]
          }
        : product
    ));
  };

  const removeRollFromProduct = (orderItemId: string, rollIndex: number) => {
    setSelectedProducts(prev => prev.map(product => 
      product.orderItemId === orderItemId 
        ? { ...product, rolls: product.rolls.filter((_, index) => index !== rollIndex) }
        : product
    ));
  };

  const updateRoll = (orderItemId: string, rollIndex: number, field: keyof InventoryRoll, value: any) => {
    setSelectedProducts(prev => prev.map(product => 
      product.orderItemId === orderItemId 
        ? { 
            ...product, 
            rolls: product.rolls.map((roll, index) => 
              index === rollIndex ? { ...roll, [field]: value } : roll
            )
          }
        : product
    ));
  };

  const createInventoryMutation = useMutation({
    mutationFn: async () => {
      if (!selectedPurchaseOrderId || selectedProducts.length === 0) {
        throw new Error(t('create.missingSelection'));
      }

      const purchaseOrder = purchaseOrders?.find(po => po.id === selectedPurchaseOrderId);
      if (!purchaseOrder) {
        throw new Error(t('create.purchaseNotFound'));
      }

      const invalidRolls = selectedProducts.some(product => 
        product.rolls.some(roll => !roll.warehouseId || roll.quantity <= 0)
      );

      if (invalidRolls) {
        throw new Error(t('create.incompleteRolls'));
      }

      if (!organizationId) throw new Error(t('terms:selectOrganization'));

      // One call writes the batch and all its rolls; the database numbers them and updates the purchase order
      const result = await receiveInventory(organizationId, {
        purchaseOrderId: selectedPurchaseOrderId,
        arrivalDate,
        note,
        rolls: selectedProducts.flatMap((product) =>
          product.rolls.map((roll) => ({
            product_id: roll.productId,
            quantity: roll.quantity,
            quality: roll.quality,
            warehouse_id: roll.warehouseId,
            shelf: roll.shelf || null,
          })),
        ),
      });

      return { id: result.id as string, number: result.number };
    },
    onSuccess: (inventory) => {
      toast({
        title: t('create.success'),
        description: t('create.created', { number: inventory.number }),
      });
      queryClient.invalidateQueries({ queryKey: ['inventories'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-summary'] });
      queryClient.invalidateQueries({ queryKey: ['purchase-orders-for-inventory'] });
      queryClient.invalidateQueries({ queryKey: ['purchases'] });
      queryClient.invalidateQueries({ queryKey: ['pending-inventory'] });
      queryClient.invalidateQueries({ queryKey: ['shelves'] });
      queryClient.invalidateQueries({ queryKey: ['shelf-products'] });
      onOpenChange(false);
      resetForm();
      onInventoryCreated?.(inventory.id);
    },
    onError: (error: Error) => {
      toast({
        title: t('create.error'),
        description: apiErrorMessage(error),
        variant: "destructive",
      });
    }
  });

  const resetForm = () => {
    setSelectedPurchaseOrderId('');
    setArrivalDate(todayInTaiwan());
    setNote('');
    setSelectedProducts([]);
    setForceCreateInventory(false);
    setErrors({});
  };

  const validateForm = () => {
    const newErrors: {[key: string]: string} = {};

    // 檢查採購單
    if (!selectedPurchaseOrderId) {
      newErrors.purchaseOrder = t('create.missingPurchase');
    }

    // 檢查到貨日期
    if (!arrivalDate) {
      newErrors.arrivalDate = t('create.missingArrivalDate');
    }

    // 檢查是否選擇了產品
    if (selectedProducts.length === 0) {
      newErrors.products = t('create.missingItems');
    }

    // 檢查每個產品的布卷資訊
    selectedProducts.forEach((product, productIndex) => {
      product.rolls.forEach((roll, rollIndex) => {
        const rollKey = `${product.orderItemId}_${rollIndex}`;
        
        if (!roll.warehouseId) {
          newErrors[`${rollKey}_warehouse`] = t('missingWarehouse');
        }
        
        if (!roll.quantity || roll.quantity <= 0) {
          newErrors[`${rollKey}_quantity`] = t('create.invalidWeight');
        }
      });
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    // 清除之前的錯誤
    setErrors({});
    
    // 驗證表單
    if (!validateForm()) {
      return;
    }

    if (checkWeightExceedsOrdered() && !forceCreateInventory) {
      setShowWeightWarning(true);
      return;
    }
    
    createInventoryMutation.mutate();
  };

  const handleForceCreate = () => {
    setForceCreateInventory(true);
    setShowWeightWarning(false);
    createInventoryMutation.mutate();
  };

  const handlePurchaseOrderSelection = (purchaseOrderId: string) => {
    setSelectedPurchaseOrderId(purchaseOrderId);
    setSelectedProducts([]);
    setPurchaseOrderSearchOpen(false);
  };

  useEffect(() => {
    if (!open) {
      resetForm();
    }
  }, [open]);

  return (
    <>
      <RecordDialog
        open={open}
        onOpenChange={onOpenChange}
        mode="create"
        title={t('receive')}
        description={t('create.description')}
        size="2xl"
        onSubmit={handleSubmit}
        submitting={createInventoryMutation.isPending}
        submitDisabled={!selectedPurchaseOrderId || selectedProducts.length === 0}
        submitLabel={t('create.submit')}
      >
          
          <div className="space-y-6">
            <div className="space-y-2">
              <Label className="text-gray-800">{t('create.purchaseRequired')}</Label>
              <Popover open={purchaseOrderSearchOpen} onOpenChange={setPurchaseOrderSearchOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox" aria-label={t('create.purchaseRequired')}
                    className={cn(
                      "w-full justify-between border-gray-300 text-gray-900 hover:bg-gray-50",
                      errors.purchaseOrder && "border-red-500"
                    )}
                    disabled={isPurchaseOrdersLoading}
                  >
                    <span className="truncate">
                      {selectedPurchaseOrder 
                        ? `${selectedPurchaseOrder.po_number} - ${selectedPurchaseOrder.factories?.name}`
                        : t('create.selectPurchase')
                      }
                    </span>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[--radix-popover-trigger-width] p-0 bg-white shadow-lg border border-gray-200 z-50">
                  <Command>
                    <CommandInput placeholder={t('create.searchPurchase')} className="h-9" />
                    <CommandList>
                      <CommandEmpty>
                        {isPurchaseOrdersLoading ? t('common:loading') : t('create.purchaseEmpty')}
                      </CommandEmpty>
                      <CommandGroup>
                        {purchaseOrders?.map((po) => {
                          const pendingItemsCount = po.purchase_order_items?.filter(item => 
                            (item.ordered_quantity || 0) > (item.received_quantity || 0)
                          ).length || 0;
                          
                          return (
                            <CommandItem
                              key={po.id}
                              value={`${po.po_number} ${po.factories?.name}`}
                              onSelect={() => handlePurchaseOrderSelection(po.id)}
                              className="cursor-pointer hover:bg-gray-100"
                            >
                              <div className="flex flex-col flex-1">
                                <span className="font-medium">{po.po_number}</span>
                                <span className="text-sm text-gray-500">{po.factories?.name}</span>
                                <div className="text-xs text-blue-600">
                                  {t('create.pendingItems', { count: pendingItemsCount })}
                                </div>
                              </div>
                              <Check
                                className={cn(
                                  "ml-auto h-4 w-4",
                                  selectedPurchaseOrderId === po.id ? "opacity-100" : "opacity-0"
                                )}
                              />
                            </CommandItem>
                          );
                        })}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
              {errors.purchaseOrder && (
                <p className="text-sm text-red-600">{errors.purchaseOrder}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label className="text-gray-800">{t('arrivalDateRequired')}</Label>
              <Input aria-label={t('arrivalDateRequired')}
                type="date"
                value={arrivalDate}
                onChange={(e) => setArrivalDate(e.target.value)}
                className={cn(
                  "border-gray-300 text-gray-900 focus:border-blue-500 focus:ring-blue-500",
                  errors.arrivalDate && "border-red-500"
                )}
              />
              {errors.arrivalDate && (
                <p className="text-sm text-red-600">{errors.arrivalDate}</p>
              )}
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

            {selectedPurchaseOrder && selectedPurchaseOrder.purchase_order_items && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-gray-900">{t('create.items')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {selectedPurchaseOrder.purchase_order_items.map((item) => {
                    const isSelected = selectedProducts.some(sp => sp.orderItemId === item.id);
                    const selectedProduct = selectedProducts.find(sp => sp.orderItemId === item.id);
                    const remainingQuantity = item.ordered_quantity - (item.received_quantity || 0);

                    return (
                      <div key={item.id} className="border border-gray-200 rounded p-4 space-y-3">
                        <div className="flex items-center space-x-3">
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={(checked) => toggleProductSelection(item, checked as boolean)}
                            className="border-gray-400 data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                          />
                          <div className="flex-1">
                            <div className="flex items-center space-x-3">
                              <div>
                                <h4 className="font-medium text-gray-900">
                                  {item.products_new.name}
                                </h4>
                                <p className="text-sm text-gray-600">
                                  {item.products_new.color && t('create.color', { color: item.products_new.color })}
                                  {item.products_new.color_code && t('create.colorCode', { code: item.products_new.color_code })}
                                </p>
                              </div>
                            </div>
                            <div className="flex space-x-2 mt-2">
                              <Badge variant="outline">
                                {t('create.ordered', { amount: item.ordered_quantity.toFixed(2) })}
                              </Badge>
                              <Badge variant="secondary">
                                {t('create.received', { amount: (item.received_quantity || 0).toFixed(2) })}
                              </Badge>
                              <Badge variant="default">
                                {t('create.outstanding', { amount: remainingQuantity.toFixed(2) })}
                              </Badge>
                            </div>
                          </div>
                        </div>

                        {isSelected && selectedProduct && (
                          <div className="pl-6 space-y-3">
                            <div className="flex justify-between items-center">
                              <Label className="text-gray-800">{t('create.rolls')}</Label>
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => addRollToProduct(item.id, item.product_id)}
                                className="border-gray-300 text-gray-700 hover:bg-gray-50" size="icon" aria-label={t('addRoll')} title={t('addRoll')}>
                                <Plus className="h-4 w-4" />
                              </Button>
                            </div>

                            {selectedProduct.rolls.map((roll, rollIndex) => {
                              const rollKey = `${item.id}_${rollIndex}`;
                              const quantityError = errors[`${rollKey}_quantity`];
                              const warehouseError = errors[`${rollKey}_warehouse`];
                              
                              return (
                                <div key={rollIndex} className="grid grid-cols-1 md:grid-cols-4 gap-4 p-3 border border-gray-100 rounded">
                                  <div className="space-y-2">
                                    <Label className="text-gray-800">{t('create.weightRequired')}</Label>
                                    <NumberInput aria-label={t('create.weightRequired')}
                                      value={roll.quantity}
                                      onValueChange={(text) => {
                                        const value = parseFloat(text) || 0;
                                        updateRoll(item.id, rollIndex, 'quantity', value);
                                      }}
                                      className={cn(
                                        "border-gray-300 text-gray-900 focus:border-blue-500 focus:ring-blue-500",
                                        quantityError && "border-red-500"
                                      )}
                                    />
                                    {quantityError && (
                                      <p className="text-sm text-red-600">{quantityError}</p>
                                    )}
                                  </div>

                                  <div className="space-y-2">
                                    <Label className="text-gray-800">{t('grade')}</Label>
                                    <Select
                                      value={roll.quality}
                                      onValueChange={(value) => updateRoll(item.id, rollIndex, 'quality', value)}
                                    >
                                      <SelectTrigger aria-label={t('grade')} className="border-gray-300 focus:border-blue-500 focus:ring-blue-500">
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        {qualityOptions().map((option) => (
                                          <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                  </div>

                                  <div className="space-y-2">
                                    <Label className="text-gray-800">{t('warehouseRequired')}</Label>
                                    <Select
                                      value={roll.warehouseId}
                                      onValueChange={(value) => updateRoll(item.id, rollIndex, 'warehouseId', value)}
                                    >
                                      <SelectTrigger aria-label={t('warehouseRequired')} className={cn(
                                        "border-gray-300 focus:border-blue-500 focus:ring-blue-500",
                                        warehouseError && "border-red-500"
                                      )}>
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
                                    {warehouseError && (
                                      <p className="text-sm text-red-600">{warehouseError}</p>
                                    )}
                                  </div>

                                  <div className="space-y-2">
                                    <Label className="text-gray-800">{t('shelfPosition')}</Label>
                                    <div className="flex space-x-2">
                                      <Input aria-label={t('shelfPosition')}
                                        value={roll.shelf || ''}
                                        onChange={(e) => updateRoll(item.id, rollIndex, 'shelf', e.target.value)}
                                        placeholder={t('optional')}
                                        className="border-gray-300 text-gray-900 focus:border-blue-500 focus:ring-blue-500"
                                      />
                                      {selectedProduct.rolls.length > 1 && (
                                        <Button
                                          type="button"
                                          variant="outline"
                                          size="sm"
                                          onClick={() => removeRollFromProduct(item.id, rollIndex)}
                                          className="text-red-600 hover:text-red-800 border-red-300 hover:bg-red-50"
                                        >
                                          <Trash2 className="h-4 w-4" />
                                        </Button>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {errors.products && (
                    <p className="text-sm text-red-600">{errors.products}</p>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

      </RecordDialog>

      <AlertDialog open={showWeightWarning} onOpenChange={setShowWeightWarning}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-orange-600">
              <AlertTriangle className="h-5 w-5" />
              {t('create.overweightTitle')}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t('create.overweightMessage')}
              <br /><br />
              {t('create.overweightQuestion')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setShowWeightWarning(false)}>
              {t('create.overweightBack')}
            </AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleForceCreate}
              className="bg-orange-600 hover:bg-orange-700"
            >
              {t('create.overweightConfirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
