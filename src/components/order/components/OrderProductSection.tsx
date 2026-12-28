import React from 'react';
import { useTranslation } from 'react-i18next';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { NumberInput } from '@/components/common/NumberInput';
import { Textarea } from '@/components/ui/textarea';
import { PackagePlus, Plus, Trash } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Combobox } from '@/components/ui/combobox';

interface Product {
  id: string;
  name: string;
  color: string | null;
  color_code: string | null;
}

interface OrderProduct {
  base_product_name: string;
  product_id: string;
  // Typed text; parsed when the order is saved
  quantity: string;
  unit_price: string;
  specifications: any;
}

interface OrderProductSectionProps {
  products: OrderProduct[];
  allProducts: Product[];
  onAddProduct: () => void;
  onRemoveProduct: (index: number) => void;
  onUpdateProduct: (index: number, field: keyof OrderProduct, value: any) => void;
  onCreateProduct: () => void;
  note: string;
  onNoteChange: (note: string) => void;
  productErrors?: { [index: number]: { product_id?: string; quantity?: string; unit_price?: string } };
}

export const OrderProductSection: React.FC<OrderProductSectionProps> = ({
  products,
  allProducts,
  onAddProduct,
  onRemoveProduct,
  onUpdateProduct,
  onCreateProduct,
  note,
  onNoteChange,
  productErrors,
}) => {
  const { t } = useTranslation(['order', 'terms', 'common']);
  // Get unique product names
  const uniqueProductNames = [...new Set(allProducts?.map(p => p.name))];

  // Get color variants for a specific product name
  const getColorVariants = (productName: string) => {
    return allProducts?.filter(p => p.name === productName) || [];
  };

  // Prepare product name options for combobox
  const productNameOptions = uniqueProductNames.map(name => ({
    value: name,
    label: name,
  }));

  return (
    <div className="space-y-4">
      {/* Products Section Header */}
      <div className="flex justify-between items-center">
        <Label className="text-gray-800">{t('form.items')}</Label>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onCreateProduct} size="icon" aria-label={t('terms:newProduct')} title={t('terms:newProduct')}>
            <PackagePlus className="h-4 w-4" />
          </Button>
          <Button type="button" variant="outline" onClick={onAddProduct} size="icon" aria-label={t('form.addItem')} title={t('form.addItem')}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Products List */}
      {products.map((product, index) => {
        const colorVariants = getColorVariants(product.base_product_name);
        const productFieldErrors = productErrors?.[index];
        
        // 改善顏色選項顯示：每個色碼都是獨立選項，同時顯示顏色和色碼
        const colorOptions = colorVariants.map(variant => {
          const displayText = variant.color && variant.color_code 
            ? `${variant.color} (${variant.color_code})`
            : variant.color || variant.color_code || t('form.noColor');
          
          return {
            value: variant.id,
            label: displayText,
          };
        });
        
        return (
          <Card key={index} className="border-gray-200">
            <CardContent className="p-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <Label className="text-gray-800">{t('terms:productNameRequired')}</Label>
                  <Combobox aria-label={t('terms:productNameRequired')}
                    options={productNameOptions}
                    value={product.base_product_name}
                    onValueChange={(value) => onUpdateProduct(index, 'base_product_name', value)}
                    placeholder={t('form.selectProduct')}
                    searchPlaceholder={t('form.searchProduct')}
                    emptyText={t('form.productEmpty')}
                    className="w-full"
                  />
                  {productFieldErrors?.product_id && (
                    <p className="text-sm text-red-600">{productFieldErrors.product_id}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="text-gray-800">{t('form.colorRequired')}</Label>
                  <Combobox aria-label={t('form.colorRequired')}
                    options={colorOptions}
                    value={product.product_id}
                    onValueChange={(value) => onUpdateProduct(index, 'product_id', value)}
                    placeholder={t('form.selectColor')}
                    searchPlaceholder={t('form.searchColor')}
                    emptyText={t('form.colorEmpty')}
                    disabled={!product.base_product_name}
                    className="w-full"
                  />
                  {productFieldErrors?.product_id && (
                    <p className="text-sm text-red-600">{productFieldErrors.product_id}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="text-gray-800">{t('form.kgRequired')}</Label>
                  <NumberInput
                    aria-label={t('form.kgCell', { position: index + 1 })}
                    value={product.quantity}
                    onValueChange={(value) => onUpdateProduct(index, 'quantity', value)}
                    className="border-gray-200 text-gray-900"
                  />
                  {productFieldErrors?.quantity && (
                    <p className="text-sm text-red-600">{productFieldErrors.quantity}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="text-gray-800">{t('form.unitPriceRequired')}</Label>
                  <NumberInput
                    aria-label={t('form.unitPriceCell', { position: index + 1 })}
                    value={product.unit_price}
                    onValueChange={(value) => onUpdateProduct(index, 'unit_price', value)}
                    className="border-gray-200 text-gray-900"
                  />
                  {productFieldErrors?.unit_price && (
                    <p className="text-sm text-red-600">{productFieldErrors.unit_price}</p>
                  )}
                </div>
              </div>

              <div className="mt-4 flex justify-between items-center">
                <div className="text-sm text-gray-700">
                  {t('form.subtotal', { amount: ((Number(product.quantity) || 0) * (Number(product.unit_price) || 0)).toLocaleString() })}
                </div>
                {products.length > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onRemoveProduct(index)}
                    className="text-red-600 hover:text-red-800"
                  >
                    <Trash className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}

      {/* Order Note */}
      <div className="space-y-2">
        <Label htmlFor="note" className="text-gray-800">{t('note')}</Label>
        <Textarea
          id="note"
          value={note}
          onChange={(e) => onNoteChange(e.target.value)}
          placeholder={t('notePlaceholder')}
          className="border-gray-200 text-gray-900"
        />
      </div>

      {/* Order Total */}
      <div className="bg-gray-50 p-4 rounded-lg">
        <div className="text-lg font-semibold text-gray-900">
          {t('form.total', { amount: products.reduce((total, p) => total + (Number(p.quantity) || 0) * (Number(p.unit_price) || 0), 0).toLocaleString() })}
        </div>
      </div>
    </div>
  );
};