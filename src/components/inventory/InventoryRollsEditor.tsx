import React from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EditableInventoryRoll, NamedOption, newInventoryRoll } from '@/hooks/useInventoryEditing';
import { ProductOption, productLabel } from '@/hooks/useProductOptions';
import { FabricQuality, qualityOptions } from '@/lib/fabricQuality';
import { NumberInput } from '@/components/common/NumberInput';

interface InventoryRollsEditorProps {
  rolls: EditableInventoryRoll[];
  onChange: (rolls: EditableInventoryRoll[]) => void;
  products: ProductOption[];
  warehouses: NamedOption[];
}

export const InventoryRollsEditor = ({ rolls, onChange, products, warehouses }: InventoryRollsEditorProps) => {
  const { t } = useTranslation(['inventory', 'terms', 'common']);
  const updateRoll = (key: string, changes: Partial<EditableInventoryRoll>) =>
    onChange(rolls.map((roll) => (roll.key === key ? { ...roll, ...changes } : roll)));

  const totalWeight = rolls.reduce((sum, roll) => sum + (Number(roll.quantity) || 0), 0);

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('rollNumber')}</TableHead>
              <TableHead className="min-w-[160px]">{t('terms:product')}</TableHead>
              <TableHead className="min-w-[120px]">{t('warehouse')}</TableHead>
              <TableHead>{t('shelf')}</TableHead>
              <TableHead className="min-w-[100px]">{t('quality')}</TableHead>
              <TableHead>{t('receivedWeightKg')}</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rolls.map((roll, index) => {
              const position = index + 1;
              const isShipped = roll.shipped > 0;

              return (
                <TableRow key={roll.key}>
                  <TableCell className="space-y-1">
                    {roll.id ? (
                      <span className="font-medium text-gray-900">{roll.roll_number}</span>
                    ) : (
                      <Input
                        aria-label={t('rollCell.rollNumber', { position })}
                        value={roll.roll_number}
                        onChange={(e) => updateRoll(roll.key, { roll_number: e.target.value })}
                      />
                    )}
                    {isShipped && (
                      <Badge variant="outline" className="border-orange-200 bg-orange-50 text-orange-700">
                        {t('terms:shippedKg', { amount: roll.shipped })}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <Select
                      value={roll.product_id}
                      onValueChange={(value) => updateRoll(roll.key, { product_id: value })}
                      disabled={isShipped}
                    >
                      <SelectTrigger aria-label={t('rollCell.product', { position })}>
                        <SelectValue placeholder={t('terms:selectProduct')} />
                      </SelectTrigger>
                      <SelectContent>
                        {products.map((product) => (
                          <SelectItem key={product.id} value={product.id}>
                            {productLabel(product)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Select value={roll.warehouse_id} onValueChange={(value) => updateRoll(roll.key, { warehouse_id: value })}>
                      <SelectTrigger aria-label={t('rollCell.warehouse', { position })}>
                        <SelectValue placeholder={t('selectWarehouse')} />
                      </SelectTrigger>
                      <SelectContent>
                        {warehouses.map((warehouse) => (
                          <SelectItem key={warehouse.id} value={warehouse.id}>
                            {warehouse.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Input
                      aria-label={t('rollCell.shelf', { position })}
                      value={roll.shelf}
                      onChange={(e) => updateRoll(roll.key, { shelf: e.target.value })}
                      placeholder={t('shelfExample')}
                    />
                  </TableCell>
                  <TableCell>
                    <Select value={roll.quality} onValueChange={(value) => updateRoll(roll.key, { quality: value as FabricQuality })}>
                      <SelectTrigger aria-label={t('rollCell.quality', { position })}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {qualityOptions().map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <NumberInput
                      aria-label={t('rollCell.weight', { position })}
                      value={roll.quantity}
                      onValueChange={(value) => updateRoll(roll.key, { quantity: value })}
                    />
                  </TableCell>
                  <TableCell>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={t('terms:removeRoll', { position })}
                      title={isShipped ? t('rollCell.shippedLocked') : undefined}
                      disabled={isShipped}
                      onClick={() => onChange(rolls.filter((other) => other.key !== roll.key))}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between">
        <Button type="button" variant="outline" onClick={() => onChange([...rolls, newInventoryRoll()])} size="icon" aria-label={t('addRoll')} title={t('addRoll')}>
          <Plus className="h-4 w-4" />
        </Button>
        <span className="text-sm font-medium text-gray-900">
          {t('terms:rollsTotal', { count: rolls.length, amount: totalWeight.toFixed(2) })}
        </span>
      </div>
    </div>
  );
};
