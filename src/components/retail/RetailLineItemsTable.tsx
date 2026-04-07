import { useMemo } from 'react';
import { Trash2, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { RetailLineItem } from '@/types/retail';
import { TRADE_CATEGORIES, TRADE_COLORS, TradeCategory } from '@/lib/constants';

interface RetailLineItemsTableProps {
  lineItems: RetailLineItem[];
  onUpdateItem: (id: string, updates: Partial<RetailLineItem>) => void;
  onDeleteItem: (id: string) => void;
  onAddBlankItem: () => void;
}

export const RetailLineItemsTable = ({
  lineItems,
  onUpdateItem,
  onDeleteItem,
  onAddBlankItem,
}: RetailLineItemsTableProps) => {
  // Group items by trade
  const groupedItems = useMemo(() => {
    const groups: Record<TradeCategory, RetailLineItem[]> = {} as any;
    TRADE_CATEGORIES.forEach((trade) => {
      groups[trade] = lineItems.filter((item) => item.trade === trade);
    });
    return groups;
  }, [lineItems]);

  // Calculate totals
  const totals = useMemo(() => {
    const includedItems = lineItems.filter((item) => !item.excluded);
    const totalCost = includedItems.reduce((sum, item) => sum + (item.totalCost || 0), 0);
    const totalPrice = includedItems.reduce((sum, item) => sum + item.totalPrice, 0);
    return { totalCost, totalPrice };
  }, [lineItems]);

  if (lineItems.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <p className="mb-3">No line items yet. Add items from the price list or create custom items.</p>
        <Button variant="outline" size="sm" onClick={onAddBlankItem}>
          <Plus className="h-4 w-4 mr-1" />
          Add Custom Item
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <span>{lineItems.length} items</span>
          <span>Cost: <span className="font-semibold text-foreground">${totals.totalCost.toFixed(2)}</span></span>
          <span>Price: <span className="font-semibold text-primary">${totals.totalPrice.toFixed(2)}</span></span>
        </div>
        <Button variant="outline" size="sm" onClick={onAddBlankItem}>
          <Plus className="h-4 w-4 mr-1" />
          Add Custom Item
        </Button>
      </div>

      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="w-10"></TableHead>
              <TableHead className="w-24">Trade</TableHead>
              <TableHead>Item Name</TableHead>
              <TableHead className="w-16 text-right">Qty</TableHead>
              <TableHead className="w-14">Unit</TableHead>
              <TableHead className="w-20 text-right">Cost</TableHead>
              <TableHead className="w-20 text-right">Price</TableHead>
              <TableHead className="w-24 text-right">Total Cost</TableHead>
              <TableHead className="w-24 text-right">Total Price</TableHead>
              <TableHead className="w-10"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {TRADE_CATEGORIES.map((trade) => {
              const items = groupedItems[trade];
              if (items.length === 0) return null;

              const tradeColors = TRADE_COLORS[trade];
              const tradeCostTotal = items.filter(i => !i.excluded).reduce((sum, i) => sum + (i.totalCost || 0), 0);
              const tradePriceTotal = items.filter(i => !i.excluded).reduce((sum, i) => sum + i.totalPrice, 0);

              return (
                <>
                  {items.map((item, idx) => (
                    <TableRow
                      key={item.id}
                      className={item.excluded ? 'opacity-50 bg-muted/30' : ''}
                      style={{
                        backgroundColor: idx === 0 ? tradeColors.bg : undefined,
                      }}
                    >
                      <TableCell className="p-2">
                        <Checkbox
                          checked={!item.excluded}
                          onCheckedChange={(checked) =>
                            onUpdateItem(item.id, { excluded: !checked })
                          }
                        />
                      </TableCell>
                      <TableCell className="p-2">
                        <Select
                          value={item.trade}
                          onValueChange={(value) =>
                            onUpdateItem(item.id, { trade: value as TradeCategory })
                          }
                        >
                          <SelectTrigger className="h-8 text-xs w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {TRADE_CATEGORIES.map((t) => (
                              <SelectItem key={t} value={t} className="text-xs">
                                {t}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="p-2">
                        <Input
                          value={item.itemName}
                          onChange={(e) =>
                            onUpdateItem(item.id, { itemName: e.target.value })
                          }
                          className="h-8 text-sm"
                          placeholder="Item name"
                        />
                      </TableCell>
                      <TableCell className="p-2">
                        <Input
                          type="number"
                          step="0.1"
                          value={item.quantity}
                          onChange={(e) => {
                            const qty = parseFloat(e.target.value) || 0;
                            onUpdateItem(item.id, {
                              quantity: qty,
                              totalCost: qty * (item.unitCost || 0),
                              totalPrice: qty * item.unitPrice,
                            });
                          }}
                          className="h-8 text-sm text-right w-full"
                        />
                      </TableCell>
                      <TableCell className="p-2">
                        <Input
                          value={item.unit}
                          onChange={(e) =>
                            onUpdateItem(item.id, { unit: e.target.value })
                          }
                          className="h-8 text-xs w-full"
                          placeholder="sq"
                        />
                      </TableCell>
                      <TableCell className="p-2">
                        <Input
                          type="number"
                          step="0.01"
                          value={item.unitCost || 0}
                          onChange={(e) => {
                            const cost = parseFloat(e.target.value) || 0;
                            onUpdateItem(item.id, {
                              unitCost: cost,
                              totalCost: item.quantity * cost,
                            });
                          }}
                          className="h-8 text-sm text-right w-full"
                        />
                      </TableCell>
                      <TableCell className="p-2">
                        <Input
                          type="number"
                          step="0.01"
                          value={item.unitPrice}
                          onChange={(e) => {
                            const price = parseFloat(e.target.value) || 0;
                            onUpdateItem(item.id, {
                              unitPrice: price,
                              totalPrice: item.quantity * price,
                            });
                          }}
                          className="h-8 text-sm text-right w-full"
                        />
                      </TableCell>
                      <TableCell className="p-2 text-right text-sm text-muted-foreground">
                        ${(item.totalCost || 0).toFixed(2)}
                      </TableCell>
                      <TableCell className="p-2 text-right font-medium text-primary">
                        ${item.totalPrice.toFixed(2)}
                      </TableCell>
                      <TableCell className="p-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:text-destructive"
                          onClick={() => onDeleteItem(item.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {/* Trade subtotal row */}
                  <TableRow className="bg-muted/30 border-t">
                    <TableCell colSpan={7} className="p-2 text-right text-sm font-medium" style={{ color: tradeColors.text }}>
                      {trade} Subtotal:
                    </TableCell>
                    <TableCell className="p-2 text-right text-sm text-muted-foreground">
                      ${tradeCostTotal.toFixed(2)}
                    </TableCell>
                    <TableCell className="p-2 text-right text-sm font-semibold" style={{ color: tradeColors.text }}>
                      ${tradePriceTotal.toFixed(2)}
                    </TableCell>
                    <TableCell></TableCell>
                  </TableRow>
                </>
              );
            })}
            {/* Grand totals row */}
            <TableRow className="bg-primary/5 border-t-2">
              <TableCell colSpan={7} className="p-3 text-right text-sm font-bold">
                GRAND TOTAL:
              </TableCell>
              <TableCell className="p-3 text-right text-sm font-semibold text-muted-foreground">
                ${totals.totalCost.toFixed(2)}
              </TableCell>
              <TableCell className="p-3 text-right text-lg font-bold text-primary">
                ${totals.totalPrice.toFixed(2)}
              </TableCell>
              <TableCell></TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>

      {/* Trade Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
        {TRADE_CATEGORIES.map((trade) => {
          const items = groupedItems[trade].filter((i) => !i.excluded);
          if (items.length === 0) return null;
          const tradeTotal = items.reduce((sum, i) => sum + i.totalPrice, 0);
          const tradeColors = TRADE_COLORS[trade];

          return (
            <div
              key={trade}
              className="rounded-lg p-2 text-center"
              style={{ backgroundColor: tradeColors.bg }}
            >
              <div
                className="text-xs font-medium truncate"
                style={{ color: tradeColors.text }}
              >
                {trade}
              </div>
              <div className="text-sm font-semibold">${tradeTotal.toFixed(0)}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};