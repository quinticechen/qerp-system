
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Plus, Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Order {
  id: string;
  order_number: string;
  note?: string;
}

interface OrderSelectorProps {
  orders?: Order[];
  selectedOrderIds: string[];
  setSelectedOrderIds: (ids: string[]) => void;
  orderSearchOpen: boolean;
  setOrderSearchOpen: (open: boolean) => void;
}

export const OrderSelector: React.FC<OrderSelectorProps> = ({
  orders,
  selectedOrderIds,
  setSelectedOrderIds,
  orderSearchOpen,
  setOrderSearchOpen,
}) => {
  const { t } = useTranslation('purchase');
  const handleOrderSelection = (orderId: string) => {
    if (!selectedOrderIds.includes(orderId)) {
      setSelectedOrderIds([...selectedOrderIds, orderId]);
    }
    setOrderSearchOpen(false);
  };

  const removeOrder = (orderId: string) => {
    setSelectedOrderIds(selectedOrderIds.filter(id => id !== orderId));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label className="text-gray-800">{t('form.orders')}</Label>
        <Popover open={orderSearchOpen} onOpenChange={setOrderSearchOpen}>
            <PopoverTrigger asChild>
              <Button variant="outline" className="ml-2" size="icon" aria-label={t('form.searchAndAddOrder')} title={t('form.searchAndAddOrder')}>
                <Plus className="h-4 w-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 p-0 bg-white shadow-lg border border-gray-200 z-50">
              <Command>
                <CommandInput placeholder={t('form.searchOrder')} className="h-9" />
                <CommandList className="max-h-60">
                  <CommandEmpty>{t('form.orderEmpty')}</CommandEmpty>
                  <CommandGroup>
                    {orders?.map((order) => (
                      <CommandItem
                        key={order.id}
                        value={order.order_number}
                        onSelect={() => handleOrderSelection(order.id)}
                        className="cursor-pointer hover:bg-gray-100"
                      >
                        <div className="flex flex-col flex-1">
                          <span>{order.order_number}</span>
                          {order.note && (
                            <span className="text-xs text-gray-500">{order.note}</span>
                          )}
                        </div>
                        <Check
                          className={cn(
                            "ml-auto h-4 w-4",
                            selectedOrderIds.includes(order.id) ? "opacity-100" : "opacity-0"
                          )}
                        />
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
      </div>
      <div className="space-y-3">
        {selectedOrderIds.length > 0 ? (
          selectedOrderIds.map((orderId) => {
            const order = orders?.find(o => o.id === orderId);
            return (
              <div key={orderId} className="flex items-center justify-between p-2 bg-blue-50 rounded">
                <div>
                  <span className="text-gray-800 font-medium">{order?.order_number}</span>
                  {order?.note && (
                    <div className="text-sm text-gray-600 mt-1">{order.note}</div>
                  )}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeOrder(orderId)}
                  className="h-8 w-8 text-red-600 hover:text-red-700"
                  aria-label={t('form.removeOrderNamed', { number: order?.order_number ?? '' })}
                  title={t('form.removeOrder')}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            );
          })
        ) : (
          <div className="text-gray-500 text-sm">{t('form.noOrders')}</div>
        )}
      </div>
    </div>
  );
};
