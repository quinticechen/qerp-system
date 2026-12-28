import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { apiErrorMessage } from '@/lib/api/client';
import { useSetShelfActive, useShelfProducts, useUpdateShelf, type Shelf } from '@/hooks/useShelves';
import { RecordDialog } from '@/components/common/RecordDialog';
import { DetailSection } from '@/components/common/DetailSection';
import { DetailField } from '@/components/common/DetailField';
import { FormField } from '@/components/common/FormField';
import { ActiveToggleButton } from '@/components/common/ActiveToggleButton';
import { qualityLabel } from '@/lib/fabricQuality';

interface ShelfDialogProps {
  // Pass the row from the latest list data so the view shows saved changes
  shelf: Shelf | null;
  onOpenChange: (open: boolean) => void;
  canEdit: boolean;
  // Names already in use, to warn before saving
  existingShelves: Shelf[];
}

// A shelf: its name, location and what it holds; a disabled shelf keeps its rolls but cannot receive new ones
export const ShelfDialog: React.FC<ShelfDialogProps> = ({ shelf, onOpenChange, canEdit, existingShelves }) => {
  const { t } = useTranslation(['shelf', 'terms', 'common']);
  const { toast } = useToast();
  const { data: products, isLoading, error } = useShelfProducts(shelf?.id ?? null);
  const updateShelf = useUpdateShelf();
  const setShelfActive = useSetShelfActive();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    setEditing(false);
  }, [shelf?.id]);

  if (!shelf) return null;

  const trimmedName = name.trim();
  const isDuplicate = existingShelves.some((other) => other.id !== shelf.id && other.name === trimmedName);
  const totalRolls = products?.reduce((sum, p) => sum + p.rollCount, 0) ?? 0;
  const totalQuantity = products?.reduce((sum, p) => sum + p.totalQuantity, 0) ?? 0;

  const startEditing = () => {
    setName(shelf.name);
    setLocation(shelf.location ?? '');
    setSaveError(null);
    setEditing(true);
  };

  const handleSave = () => {
    const changes = {
      ...(trimmedName !== shelf.name ? { name: trimmedName } : {}),
      ...(location.trim() !== (shelf.location ?? '') ? { location: location.trim() } : {}),
    };
    if (Object.keys(changes).length === 0) {
      setEditing(false);
      return;
    }
    updateShelf.mutate(
      { id: shelf.id, changes },
      {
        onSuccess: () => {
          toast({ title: t('updated'), description: t('updatedHint') });
          setEditing(false);
        },
        onError: (mutationError: Error) => setSaveError(apiErrorMessage(mutationError)),
      },
    );
  };

  const handleToggleActive = () =>
    setShelfActive.mutate(
      { id: shelf.id, isActive: !shelf.isActive },
      {
        onSuccess: () => {
          toast({
            title: shelf.isActive ? t('deactivated') : t('activated'),
            description: shelf.isActive ? t('deactivatedHint', { name: shelf.name }) : t('activatedHint', { name: shelf.name }),
          });
          setEditing(false);
        },
        onError: (mutationError: Error) => setSaveError(apiErrorMessage(mutationError)),
      },
    );

  return (
    <RecordDialog
      open
      onOpenChange={onOpenChange}
      mode={editing ? 'edit' : 'view'}
      title={editing ? t('edit') : t('title', { name: shelf.name })}
      description={editing ? undefined : t('description')}
      size="lg"
      history={{ recordId: shelf.id }}
      onEdit={canEdit ? startEditing : undefined}
      onCancelEdit={() => setEditing(false)}
      onSubmit={handleSave}
      submitting={updateShelf.isPending}
      submitDisabled={!trimmedName || isDuplicate}
      error={saveError}
      editActions={
        <ActiveToggleButton isActive={shelf.isActive} subject={t('subject')} onToggle={handleToggleActive} disabled={setShelfActive.isPending} />
      }
    >
      {editing ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label={t('name')} htmlFor="shelf-name" required error={isDuplicate ? t('duplicateName') : undefined}>
            <Input id="shelf-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={t('nameExample')} />
          </FormField>
          <FormField label={t('location')} htmlFor="shelf-location">
            <Input id="shelf-location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder={t('locationExample')} />
          </FormField>
        </div>
      ) : (
        <>
          <DetailSection fields>
            <DetailField label={t('name')}>{shelf.name}</DetailField>
            <DetailField label={t('location')}>{shelf.location}</DetailField>
            <DetailField label={t('terms:status')}>
              <Badge
                variant="outline"
                className={shelf.isActive ? 'border-green-200 bg-green-100 text-green-800' : 'border-gray-300 bg-gray-100 text-gray-600'}
              >
                {shelf.isActive ? t('terms:active') : t('terms:inactive')}
              </Badge>
            </DetailField>
          </DetailSection>

          <DetailSection title={t('products')}>
            {isLoading ? (
              <p className="py-8 text-center text-gray-500">{t('common:loading')}</p>
            ) : error ? (
              <p className="py-8 text-center text-red-600">{t('loadError', { message: (error as Error).message })}</p>
            ) : !products || products.length === 0 ? (
              <p className="py-8 text-center text-gray-500">{t('noProducts')}</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('terms:product')}</TableHead>
                    <TableHead>{t('terms:color')}</TableHead>
                    <TableHead>{t('grade')}</TableHead>
                    <TableHead className="text-right">{t('rolls')}</TableHead>
                    <TableHead className="text-right">{t('quantityKg')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.map((product) => (
                    <TableRow key={product.productId}>
                      <TableCell className="font-medium text-gray-900">{product.productName}</TableCell>
                      <TableCell className="text-gray-700">
                        {product.color || '-'}
                        {product.colorCode && <span className="ml-1 text-xs text-gray-500">({product.colorCode})</span>}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {product.qualities.map((quality) => (
                            <Badge key={quality} variant="outline">
                              {qualityLabel(quality)}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">{product.rollCount}</TableCell>
                      <TableCell className="text-right">{product.totalQuantity.toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow>
                    <TableCell colSpan={3}>{t('total')}</TableCell>
                    <TableCell className="text-right">{totalRolls}</TableCell>
                    <TableCell className="text-right">{totalQuantity.toFixed(2)}</TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            )}
          </DetailSection>
        </>
      )}
    </RecordDialog>
  );
};
