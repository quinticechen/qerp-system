import React from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EditableShippingItem, ShippableRoll, newShippingItem } from '@/hooks/useShippingItems';
import { productLabel } from '@/hooks/useProductOptions';
import { qualityLabel } from '@/lib/fabricQuality';
import { NumberInput } from '@/components/common/NumberInput';

interface ShippingItemsEditorProps {
  items: EditableShippingItem[];
  onChange: (items: EditableShippingItem[]) => void;
  rolls: ShippableRoll[];
  capacityOf: (rollId: string) => number;
}


export const ShippingItemsEditor = ({ items, onChange, rolls, capacityOf }: ShippingItemsEditorProps) => {
  const { t } = useTranslation(['shipping', 'terms', 'common']);
  const updateItem = (key: string, changes: Partial<EditableShippingItem>) =>
    onChange(items.map((item) => (item.key === key ? { ...item, ...changes } : item)));

  const totalWeight = items.reduce((sum, item) => sum + (Number(item.shipped_quantity) || 0), 0);

  return (
    <div className="space-y-3">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[55%]">{t('roll')}</TableHead>
            <TableHead>{t('weightKg')}</TableHead>
            <TableHead className="w-12" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item, index) => {
            const position = index + 1;
            // A roll can appear only once; other rows' rolls are not offered again
            const takenElsewhere = new Set(items.filter((other) => other.key !== item.key).map((other) => other.inventory_roll_id));
            const options = rolls.filter((roll) => !takenElsewhere.has(roll.id));

            return (
              <TableRow key={item.key}>
                <TableCell>
                  <Select value={item.inventory_roll_id} onValueChange={(value) => updateItem(item.key, { inventory_roll_id: value })}>
                    <SelectTrigger aria-label={t('rollCell', { position })}>
                      <SelectValue placeholder={t('selectRoll')} />
                    </SelectTrigger>
                    <SelectContent>
                      {options.map((roll) => (
                        <SelectItem key={roll.id} value={roll.id}>
                          {`${roll.roll_number}｜${roll.products_new ? productLabel(roll.products_new) : ''}｜${qualityLabel(roll.quality)}`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell className="space-y-1">
                  <NumberInput
                    aria-label={t('weightCell', { position })}
                    value={item.shipped_quantity}
                    onValueChange={(value) => updateItem(item.key, { shipped_quantity: value })}
                  />
                  {item.inventory_roll_id && (
                    <span className="block text-xs text-gray-500">{t('maxKg', { amount: capacityOf(item.inventory_roll_id) })}</span>
                  )}
                </TableCell>
                <TableCell>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={t('terms:removeRoll', { position })}
                    onClick={() => onChange(items.filter((other) => other.key !== item.key))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <div className="flex items-center justify-between">
        <Button type="button" variant="outline" onClick={() => onChange([...items, newShippingItem()])} size="icon" aria-label={t('addShippedRoll')} title={t('addShippedRoll')}>
          <Plus className="h-4 w-4" />
        </Button>
        <span className="text-sm font-medium text-gray-900">
          {t('terms:rollsTotal', { count: items.length, amount: totalWeight.toFixed(2) })}
        </span>
      </div>
    </div>
  );
};
