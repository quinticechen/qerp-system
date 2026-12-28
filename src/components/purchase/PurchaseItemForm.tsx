
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Label } from '@/components/ui/label';
import { Check, ChevronsUpDown, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PurchaseItem } from './types';
import { NumberInput } from '@/components/common/NumberInput';

interface Product {
  id: string;
  name: string;
  color: string | null;
  color_code: string | null;
}

interface PurchaseItemFormProps {
  item: PurchaseItem;
  index: number;
  products?: Product[];
  uniqueProductNames: string[];
  getColorVariants: (productName: string) => Product[];
  updateItem: (index: number, field: keyof PurchaseItem, value: any) => void;
  removeItem: (index: number) => void;
  canRemove: boolean;
  productNameOpen: boolean;
  setProductNameOpen: (open: boolean) => void;
  colorOpen: boolean;
  setColorOpen: (open: boolean) => void;
  errors?: { product_id?: string; ordered_quantity?: string; unit_price?: string };
}

export const PurchaseItemForm: React.FC<PurchaseItemFormProps> = ({
  item,
  index,
  products,
  uniqueProductNames,
  getColorVariants,
  updateItem,
  removeItem,
  canRemove,
  productNameOpen,
  setProductNameOpen,
  colorOpen,
  setColorOpen,
  errors,
}) => {
  const { t } = useTranslation(['purchase', 'terms', 'common']);
  console.log(`PurchaseItemForm ${index} - Received item:`, item);
  console.log(`PurchaseItemForm ${index} - selected_product_name:`, item.selected_product_name);

  // Get available color variants for the selected product
  const availableColorVariants = item.selected_product_name 
    ? getColorVariants(item.selected_product_name) 
    : [];

  // Get the selected product details
  const selectedProduct = item.product_id 
    ? products?.find(p => p.id === item.product_id)
    : null;

  console.log(`PurchaseItemForm ${index} - Available color variants:`, availableColorVariants);
  console.log(`PurchaseItemForm ${index} - Selected product:`, selectedProduct);

  const handleProductNameSelect = (productName: string) => {
    console.log(`PurchaseItemForm ${index} - Selecting product name:`, productName);
    
    // Update product name
    updateItem(index, 'selected_product_name', productName);
    
    // Clear product ID when product name changes
    updateItem(index, 'product_id', '');
    
    // Reset other fields
    updateItem(index, 'unit_price', 0);
    updateItem(index, 'ordered_quantity', 0);
    updateItem(index, 'specifications', '');
    
    // Close dropdown
    setProductNameOpen(false);
    
    console.log(`PurchaseItemForm ${index} - Product name selection completed`);
  };

  const handleColorSelect = (productId: string) => {
    console.log(`PurchaseItemForm ${index} - Selecting product ID:`, productId);
    
    // Update the product_id
    updateItem(index, 'product_id', productId);
    
    // Close the dropdown
    setColorOpen(false);
    
    console.log(`PurchaseItemForm ${index} - Color selection completed`);
  };

  return (
    <div className="border border-gray-200 rounded p-4 space-y-4">
      <div className="flex items-start gap-4">
      <div className="grid flex-1 grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Product Name Selection */}
        <div className="space-y-2">
          <Label>{t('terms:productNameRequired')}</Label>
          <Popover open={productNameOpen} onOpenChange={setProductNameOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox" aria-label={t('terms:productNameRequired')}
                className="w-full justify-between"
              >
                <span className="truncate">
                  {item.selected_product_name || t('form.selectProductName')}
                </span>
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
              <Command>
                <CommandInput placeholder={t('form.searchProductName')} />
                <CommandList>
                  <CommandEmpty>
                    {uniqueProductNames.length === 0 ? t('form.noProducts') : t('form.productEmpty')}
                  </CommandEmpty>
                  <CommandGroup>
                    {uniqueProductNames.map((name) => (
                      <CommandItem
                        key={name}
                        value={name}
                        onSelect={() => handleProductNameSelect(name)}
                      >
                        <span className="flex-1">{name}</span>
                        <Check
                          className={cn(
                            "ml-auto h-4 w-4",
                            item.selected_product_name === name ? "opacity-100" : "opacity-0"
                          )}
                        />
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
          {errors?.product_id && (
            <p className="text-sm text-red-600">{errors.product_id}</p>
          )}
        </div>

        {/* Color/Color Code Selection */}
        <div className="space-y-2">
          <Label>{t('form.colorRequired')}</Label>
          <Popover open={colorOpen} onOpenChange={setColorOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox" aria-label={t('form.colorRequired')}
                disabled={!item.selected_product_name || availableColorVariants.length === 0}
                className="w-full justify-between"
              >
                <span className="truncate">
                  {selectedProduct ? (
                    <span>
                      {selectedProduct.color || t('form.noColor')} 
                      {selectedProduct.color_code ? ` (${selectedProduct.color_code})` : ''}
                    </span>
                  ) : (
                    t('form.selectColor')
                  )}
                </span>
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
              <Command>
                <CommandInput placeholder={t('form.searchColor')} />
                <CommandList>
                  <CommandEmpty>{t('form.colorEmpty')}</CommandEmpty>
                  <CommandGroup>
                    {availableColorVariants.map((variant) => (
                      <CommandItem
                        key={variant.id}
                        value={`${variant.color || t('form.noColor')} ${variant.color_code || ''}`}
                        onSelect={() => handleColorSelect(variant.id)}
                      >
                        <span className="flex-1">
                          {variant.color || t('form.noColor')} 
                          {variant.color_code ? ` (${variant.color_code})` : ''}
                        </span>
                        <Check
                          className={cn(
                            "ml-auto h-4 w-4",
                            item.product_id === variant.id ? "opacity-100" : "opacity-0"
                          )}
                        />
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
          {errors?.product_id && (
            <p className="text-sm text-red-600">{errors.product_id}</p>
          )}
        </div>

        {/* Quantity Input */}
        <div className="space-y-2">
          <Label>{t('form.quantityRequired')}</Label>
          <NumberInput aria-label={t('form.quantityRequired')}
            value={item.ordered_quantity}
            onValueChange={(text) => updateItem(index, 'ordered_quantity', parseFloat(text) || 0)}
            placeholder={t('form.quantityPlaceholder')}
          />
          {errors?.ordered_quantity && (
            <p className="text-sm text-red-600">{errors.ordered_quantity}</p>
          )}
        </div>

        {/* Unit Price Input */}
        <div className="space-y-2">
          <Label>{t('form.unitPriceRequired')}</Label>
          <NumberInput aria-label={t('form.unitPriceRequired')}
            value={item.unit_price}
            onValueChange={(text) => updateItem(index, 'unit_price', parseFloat(text) || 0)}
            placeholder={t('form.unitPricePlaceholder')}
          />
          {errors?.unit_price && (
            <p className="text-sm text-red-600">{errors.unit_price}</p>
          )}
        </div>
      </div>

        {canRemove && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => removeItem(index)}
            className="mt-8 shrink-0 border-red-300 text-red-700 hover:bg-red-50"
            aria-label={t('form.removeItemCell', { position: index + 1 })}
            title={t('form.removeItem')}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Subtotal Display */}
      {item.ordered_quantity > 0 && item.unit_price > 0 && (
        <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded">
          {t('form.subtotal', { amount: (item.ordered_quantity * item.unit_price).toFixed(2) })}
        </div>
      )}
    </div>
  );
};
