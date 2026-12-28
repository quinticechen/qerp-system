import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCurrentOrganization } from '@/hooks/useCurrentOrganization';
import { PRODUCT_CATALOG_QUERY_KEY, type CatalogProduct } from '@/hooks/useProductCatalog';
import { DEFAULT_PRODUCT_CATEGORY, PRODUCT_CATEGORIES, productCategoryLabel, setProductActive, updateProduct, type ProductChanges } from '@/lib/api/products';
import { apiErrorMessage } from '@/lib/api/client';
import { RecordDialog } from '@/components/common/RecordDialog';
import { DetailSection } from '@/components/common/DetailSection';
import { DetailField } from '@/components/common/DetailField';
import { FormField } from '@/components/common/FormField';
import { ActiveToggleButton } from '@/components/common/ActiveToggleButton';
import { useFormat } from '@/hooks/useFormat';

interface ProductGroupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: CatalogProduct | null;
  // Open without the 編輯 button (members without canEditProducts)
  readOnly?: boolean;
}

// The product layer: name, category and unit shared by all its colors, and whether it can be ordered
export const ProductGroupDialog: React.FC<ProductGroupDialogProps> = ({ open, onOpenChange, product, readOnly = false }) => {
  const { t } = useTranslation(['product', 'terms', 'common']);
  const { formatNumber } = useFormat();
  const queryClient = useQueryClient();
  const { organizationId } = useCurrentOrganization();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState(DEFAULT_PRODUCT_CATEGORY);
  const [unitOfMeasure, setUnitOfMeasure] = useState('KG');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setEditing(false);
  }, [open, product?.id]);

  if (!product) return null;

  const refresh = () => queryClient.invalidateQueries({ queryKey: [PRODUCT_CATALOG_QUERY_KEY] });

  const startEditing = () => {
    setName(product.name);
    setCategory(product.category);
    setUnitOfMeasure(product.unitOfMeasure);
    setEditing(true);
  };

  const handleSave = async () => {
    if (!organizationId) return;

    const changes: ProductChanges = {};
    if (name.trim() !== product.name) changes.name = name;
    if (category !== product.category) changes.category = category;
    if (unitOfMeasure.trim() !== product.unitOfMeasure) changes.unit_of_measure = unitOfMeasure;
    if (Object.keys(changes).length === 0) {
      setEditing(false);
      return;
    }

    setSaving(true);
    try {
      await updateProduct(organizationId, product.id, changes);
      toast.success(t('group.updated'));
      await refresh();
      setEditing(false);
    } catch (error) {
      toast.error(t('group.updateError', { message: apiErrorMessage(error) }));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async () => {
    if (!organizationId) return;
    setSaving(true);
    try {
      await setProductActive(organizationId, product.id, !product.isActive);
      toast.success(product.isActive ? t('group.deactivated') : t('group.activated'));
      await refresh();
      setEditing(false);
    } catch (error) {
      toast.error(t('statusError', { message: apiErrorMessage(error) }));
    } finally {
      setSaving(false);
    }
  };

  return (
    <RecordDialog
      open={open}
      onOpenChange={onOpenChange}
      mode={editing ? 'edit' : 'view'}
      title={editing ? t('group.edit') : t('group.details')}
      description={editing ? t('group.scope', { count: product.colors.length }) : product.name}
      history={{ recordId: product.id, creation: { tableName: 'product_groups', createdBy: product.createdBy, createdAt: product.createdAt } }}
      onEdit={readOnly ? undefined : startEditing}
      onCancelEdit={() => setEditing(false)}
      onSubmit={handleSave}
      submitting={saving}
      submitDisabled={!name.trim()}
      editActions={<ActiveToggleButton isActive={product.isActive} subject={t('group.subject')} onToggle={handleToggleActive} disabled={saving} />}
    >
      {editing ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label={t('terms:productName')} htmlFor="product-name" required wide>
            <Input id="product-name" value={name} onChange={(e) => setName(e.target.value)} />
          </FormField>
          <FormField label={t('category')} htmlFor="product-category">
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger id="product-category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PRODUCT_CATEGORIES.map((item) => (
                  <SelectItem key={item} value={item}>
                    {productCategoryLabel(item)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField label={t('unit')} htmlFor="product-unit">
            <Input id="product-unit" value={unitOfMeasure} onChange={(e) => setUnitOfMeasure(e.target.value)} />
          </FormField>
        </div>
      ) : (
        <DetailSection fields>
          <DetailField label={t('terms:productName')}>{product.name}</DetailField>
          <DetailField label={t('terms:status')}>
            <Badge variant="outline" className={product.isActive ? 'border-green-200 bg-green-100 text-green-800' : 'border-gray-300 text-gray-600'}>
              {product.isActive ? t('terms:active') : t('inactiveNow')}
            </Badge>
          </DetailField>
          <DetailField label={t('category')}>{productCategoryLabel(product.category)}</DetailField>
          <DetailField label={t('unit')}>{product.unitOfMeasure}</DetailField>
          <DetailField label={t('group.colorCount')}>{t('group.colors', { count: product.colors.length })}</DetailField>
          <DetailField label={t('currentStock')}>{`${formatNumber(product.stockQuantity)} ${product.unitOfMeasure}`}</DetailField>
        </DetailSection>
      )}
    </RecordDialog>
  );
};
