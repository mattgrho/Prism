import { useMemo } from 'react';
import { Trash2, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { SupplementLineItem } from '@/types/supplement';
import { TRADE_CATEGORIES, TRADE_COLORS, TradeCategory } from '@/lib/constants';

interface SupplementLineItemsTableProps {
  lineItems: SupplementLineItem[];
  onUpdateItem: (id: string, updates: Partial<SupplementLineItem>) => void;
  onDeleteItem: (id: string) => void;
  onAddBlankItem: () => void;
}

const SOURCE_LABELS: Record<string, string> = {
  price_list: 'Price List',
  xactimate_catalog: 'Catalog',
  parsed_scope: 'Scope',
};

export const SupplementLineItemsTable = ({
  lineItems, onUpdateItem, onDeleteItem, onAddBlankItem,
}: SupplementLineItemsTableProps) => {
  const groupedItems = useMemo(() => {
    const groups: Record<TradeCategory, SupplementLineItem[]> = {} as any;
    TRADE_CATEGORIES.forEach(t => { groups[t] = lineItems.filter(i => i.trade === t); });
    return groups;
  }, [lineItems]);

  const totals = useMemo(() => {
    const included = lineItems.filter(i => !i.excluded);
    return { total: included.reduce((s, i) => s + i.totalPrice, 0) };
  }, [lineItems]);

  if (lineItems.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <p className="mb-3">No line items yet. Add items from the picker or create custom items.</p>
        <Button variant="outline" size="sm" onClick={onAddBlankItem}>
          <Plus className="h-4 w-4 mr-1" />Add Custom Item
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <span>{lineItems.length} items</span>
          <span>Total: <span className="font-semibold text-primary">${totals.total.toFixed(2)}</span></span>
        </div>
        <Button variant="outline" size="sm" onClick={onAddBlankItem}>
          <Plus className="h-4 w-4 mr-1" />Add Custom Item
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
              <TableHead className="w-24 text-right">Unit Price</TableHead>
              <TableHead className="w-24 text-right">Total</TableHead>
              <TableHead className="w-16">Source</TableHead>
              <TableHead className="w-10"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {TRADE_CATEGORIES.map(trade => {
              const items = groupedItems[trade];
              if (items.length === 0) return null;
              const tc = TRADE_COLORS[trade];
              const tradeTotal = items.filter(i => !i.excluded).reduce((s, i) => s + i.totalPrice, 0);

              return (
                <>{items.map((item, idx) => (
                  <TableRow key={item.id} className={item.excluded ? 'opacity-50 bg-muted/30' : ''} style={{ backgroundColor: idx === 0 ? tc.bg : undefined }}>
                    <TableCell className="p-2">
                      <Checkbox checked={!item.excluded} onCheckedChange={(c) => onUpdateItem(item.id, { excluded: !c })} />
                    </TableCell>
                    <TableCell className="p-2">
                      <Select value={item.trade} onValueChange={(v) => onUpdateItem(item.id, { trade: v as TradeCategory })}>
                        <SelectTrigger className="h-8 text-xs w-full"><SelectValue /></SelectTrigger>
                        <SelectContent>{TRADE_CATEGORIES.map(t => <SelectItem key={t} value={t} className="text-xs">{t}</SelectItem>)}</SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="p-2">
                      <Input value={item.itemName} onChange={(e) => onUpdateItem(item.id, { itemName: e.target.value })} className="h-8 text-sm" placeholder="Item name" />
                    </TableCell>
                    <TableCell className="p-2">
                      <Input type="number" step="0.1" value={item.quantity} onChange={(e) => { const q = parseFloat(e.target.value) || 0; onUpdateItem(item.id, { quantity: q, totalPrice: q * item.unitPrice }); }} className="h-8 text-sm text-right w-full" />
                    </TableCell>
                    <TableCell className="p-2">
                      <Input value={item.unit} onChange={(e) => onUpdateItem(item.id, { unit: e.target.value })} className="h-8 text-xs w-full" />
                    </TableCell>
                    <TableCell className="p-2">
                      <Input type="number" step="0.01" value={item.unitPrice} onChange={(e) => { const p = parseFloat(e.target.value) || 0; onUpdateItem(item.id, { unitPrice: p, totalPrice: item.quantity * p }); }} className="h-8 text-sm text-right w-full" />
                    </TableCell>
                    <TableCell className="p-2 text-right font-medium text-primary">${item.totalPrice.toFixed(2)}</TableCell>
                    <TableCell className="p-2">
                      <Badge variant="outline" className="text-[10px] px-1">{SOURCE_LABELS[item.source] || item.source}</Badge>
                    </TableCell>
                    <TableCell className="p-2">
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => onDeleteItem(item.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-muted/30 border-t">
                  <TableCell colSpan={6} className="p-2 text-right text-sm font-medium" style={{ color: tc.text }}>{trade} Subtotal:</TableCell>
                  <TableCell className="p-2 text-right text-sm font-semibold" style={{ color: tc.text }}>${tradeTotal.toFixed(2)}</TableCell>
                  <TableCell colSpan={2}></TableCell>
                </TableRow>
                </>
              );
            })}
            <TableRow className="bg-primary/5 border-t-2">
              <TableCell colSpan={6} className="p-3 text-right text-sm font-bold">GRAND TOTAL:</TableCell>
              <TableCell className="p-3 text-right text-lg font-bold text-primary">${totals.total.toFixed(2)}</TableCell>
              <TableCell colSpan={2}></TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>

      {/* Trade summary chips */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
        {TRADE_CATEGORIES.map(trade => {
          const items = groupedItems[trade].filter(i => !i.excluded);
          if (items.length === 0) return null;
          const tradeTotal = items.reduce((s, i) => s + i.totalPrice, 0);
          const tc = TRADE_COLORS[trade];
          return (
            <div key={trade} className="rounded-lg p-2 text-center" style={{ backgroundColor: tc.bg }}>
              <div className="text-xs font-medium truncate" style={{ color: tc.text }}>{trade}</div>
              <div className="text-sm font-semibold">${tradeTotal.toFixed(0)}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
