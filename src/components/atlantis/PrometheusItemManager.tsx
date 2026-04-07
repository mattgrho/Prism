import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Plus, Search, Package } from 'lucide-react';
import { TRADE_CATEGORIES, TradeCategory } from '@/lib/constants';
import { XactimateCatalogItem } from '@/hooks/useXactimateCatalog';

interface SupplementItem {
  item_name: string;
  xactimate_code: string | null;
  trade_category: string;
  unit: string;
  quantity: number;
  unit_price: number;
  total: number;
  justification: string;
  is_new?: boolean;
  is_original?: boolean;
  line_number?: string | null;
}

interface PrometheusItemManagerProps {
  catalogItems: XactimateCatalogItem[];
  onAddItem: (item: SupplementItem) => void;
}

export const PrometheusItemManager = ({ catalogItems, onAddItem }: PrometheusItemManagerProps) => {
  const [open, setOpen] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogTradeFilter, setCatalogTradeFilter] = useState<string>('all');
  
  // Custom item form
  const [customItem, setCustomItem] = useState({
    item_name: '',
    xactimate_code: '',
    trade_category: '' as string,
    unit: 'EA',
    quantity: 1,
    unit_price: 0,
    justification: '',
  });

  const filteredCatalog = catalogItems.filter(item => {
    const matchesSearch = !catalogSearch || 
      item.itemName.toLowerCase().includes(catalogSearch.toLowerCase()) ||
      (item.xactimateCode?.toLowerCase().includes(catalogSearch.toLowerCase()));
    const matchesTrade = catalogTradeFilter === 'all' || item.tradeCategory === catalogTradeFilter;
    return matchesSearch && matchesTrade;
  });

  const handleAddFromCatalog = (catalogItem: XactimateCatalogItem) => {
    onAddItem({
      item_name: catalogItem.itemName,
      xactimate_code: catalogItem.xactimateCode,
      trade_category: catalogItem.tradeCategory,
      unit: catalogItem.unit,
      quantity: 1,
      unit_price: catalogItem.unitPrice,
      total: catalogItem.unitPrice,
      justification: 'Added from Xactimate catalog by contractor',
      is_new: true,
    });
    setOpen(false);
  };

  const handleAddCustom = () => {
    if (!customItem.item_name || !customItem.trade_category || customItem.unit_price <= 0) return;
    onAddItem({
      item_name: customItem.item_name,
      xactimate_code: customItem.xactimate_code || null,
      trade_category: customItem.trade_category,
      unit: customItem.unit,
      quantity: customItem.quantity,
      unit_price: customItem.unit_price,
      total: customItem.quantity * customItem.unit_price,
      justification: customItem.justification || 'Custom item added by contractor',
      is_new: true,
    });
    setCustomItem({ item_name: '', xactimate_code: '', trade_category: '', unit: 'EA', quantity: 1, unit_price: 0, justification: '' });
    setOpen(false);
  };

  const uniqueTrades = [...new Set(catalogItems.map(i => i.tradeCategory))].sort();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5">
          <Plus className="w-4 h-4" />
          Add Item
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="w-5 h-5 text-primary" />
            Add Supplement Item
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="catalog" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="catalog">From Catalog</TabsTrigger>
            <TabsTrigger value="custom">Custom Item</TabsTrigger>
          </TabsList>

          <TabsContent value="catalog" className="space-y-3">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search items or Xactimate codes..."
                  value={catalogSearch}
                  onChange={e => setCatalogSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select value={catalogTradeFilter} onValueChange={setCatalogTradeFilter}>
                <SelectTrigger className="w-[160px]">
                  <SelectValue placeholder="All Trades" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Trades</SelectItem>
                  {uniqueTrades.map(t => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <ScrollArea className="h-[350px] border rounded-lg">
              {filteredCatalog.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground text-sm">
                  {catalogItems.length === 0 ? 'No catalog items available' : 'No items match your search'}
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {filteredCatalog.slice(0, 50).map(item => (
                    <button
                      key={item.id}
                      onClick={() => handleAddFromCatalog(item)}
                      className="w-full flex items-center justify-between px-4 py-3 hover:bg-muted/50 transition-colors text-left"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{item.itemName}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          {item.xactimateCode && (
                            <span className="text-[10px] font-mono text-muted-foreground">{item.xactimateCode}</span>
                          )}
                          <span className="text-[10px] text-muted-foreground">{item.tradeCategory}</span>
                        </div>
                      </div>
                      <div className="text-right ml-3">
                        <p className="text-sm font-mono font-semibold text-foreground">${item.unitPrice.toFixed(2)}</p>
                        <p className="text-[10px] text-muted-foreground">per {item.unit}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </ScrollArea>
          </TabsContent>

          <TabsContent value="custom" className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1.5">
                <Label className="text-xs">Item Name *</Label>
                <Input value={customItem.item_name} onChange={e => setCustomItem(p => ({ ...p, item_name: e.target.value }))} placeholder="e.g. Ice & Water Shield" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Xactimate Code</Label>
                <Input value={customItem.xactimate_code} onChange={e => setCustomItem(p => ({ ...p, xactimate_code: e.target.value }))} placeholder="e.g. RFG FELT" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Trade Category *</Label>
                <Select value={customItem.trade_category} onValueChange={v => setCustomItem(p => ({ ...p, trade_category: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select trade..." /></SelectTrigger>
                  <SelectContent>
                    {TRADE_CATEGORIES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Unit</Label>
                <Select value={customItem.unit} onValueChange={v => setCustomItem(p => ({ ...p, unit: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {['SQ', 'SF', 'LF', 'EA', 'HR', 'DAY', 'BD FT', 'GAL'].map(u => (
                      <SelectItem key={u} value={u}>{u}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Quantity *</Label>
                <Input type="number" min={0.01} step={0.01} value={customItem.quantity} onChange={e => setCustomItem(p => ({ ...p, quantity: parseFloat(e.target.value) || 0 }))} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Unit Price *</Label>
                <Input type="number" min={0.01} step={0.01} value={customItem.unit_price} onChange={e => setCustomItem(p => ({ ...p, unit_price: parseFloat(e.target.value) || 0 }))} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Est. Total</Label>
                <p className="text-lg font-mono font-bold text-primary pt-1">${(customItem.quantity * customItem.unit_price).toFixed(2)}</p>
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label className="text-xs">Justification</Label>
                <Input value={customItem.justification} onChange={e => setCustomItem(p => ({ ...p, justification: e.target.value }))} placeholder="Reason for adding this item..." />
              </div>
            </div>
            <Button onClick={handleAddCustom} disabled={!customItem.item_name || !customItem.trade_category || customItem.unit_price <= 0} className="w-full">
              <Plus className="w-4 h-4 mr-2" />
              Add Custom Item
            </Button>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};
