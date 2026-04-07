import { useState } from 'react';
import { Plus, Search, Tag, Database, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from '@/components/ui/accordion';
import { PriceList, PriceListItem } from '@/types/retail';
import { SupplementLineItem } from '@/types/supplement';
import { XactimateCatalogItem } from '@/hooks/useXactimateCatalog';
import { TRADE_CATEGORIES, TRADE_COLORS, TradeCategory, MaterialItem, safeNum } from '@/lib/constants';

interface SupplementLineItemPickerProps {
  priceList: PriceList | null;
  priceListLoading: boolean;
  onCreatePriceList: () => void;
  xactimateCatalog: XactimateCatalogItem[];
  xactimateCatalogLoading: boolean;
  parsedScopeItems: MaterialItem[];
  onAddItem: (item: Omit<SupplementLineItem, 'id'>) => void;
}

export const SupplementLineItemPicker = ({
  priceList,
  priceListLoading,
  onCreatePriceList,
  xactimateCatalog,
  xactimateCatalogLoading,
  parsedScopeItems,
  onAddItem,
}: SupplementLineItemPickerProps) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('parsed');

  const filterBySearch = (name: string) =>
    name.toLowerCase().includes(searchQuery.toLowerCase());

  // --- Price List Tab ---
  const renderPriceList = () => {
    if (priceListLoading) return <div className="py-8 flex justify-center"><LoadingSpinner size="md" text="Loading price list..." /></div>;
    if (!priceList) {
      return (
        <div className="py-8 text-center">
          <p className="text-sm text-muted-foreground mb-4">No price list found. Create one?</p>
          <Button onClick={onCreatePriceList}><Plus className="h-4 w-4 mr-2" />Create Default Price List</Button>
        </div>
      );
    }

    const filtered = priceList.items.filter(i => filterBySearch(i.itemName) || filterBySearch(i.tradeCategory));
    const grouped: Record<string, PriceListItem[]> = {};
    TRADE_CATEGORIES.forEach(t => { grouped[t] = filtered.filter(i => i.tradeCategory === t); });

    return (
      <Accordion type="multiple" className="w-full">
        {TRADE_CATEGORIES.map(trade => {
          const items = grouped[trade];
          if (!items || items.length === 0) return null;
          const tc = TRADE_COLORS[trade];
          return (
            <AccordionItem key={trade} value={trade}>
              <AccordionTrigger className="py-2 hover:no-underline">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: tc.border }} />
                  <span>{trade}</span>
                  <Badge variant="secondary" className="text-xs">{items.length}</Badge>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-1 pl-5">
                  {items.map(item => (
                    <div key={item.id} className="flex items-center justify-between py-1.5 px-2 rounded hover:bg-muted/50 cursor-pointer group" onClick={() => addFromPriceList(item)}>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm truncate">{item.itemName}</div>
                        <div className="text-xs text-muted-foreground">${item.unitPrice.toFixed(2)} / {item.unit}</div>
                      </div>
                      <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100" onClick={(e) => { e.stopPropagation(); addFromPriceList(item); }}>
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>
    );
  };

  const addFromPriceList = (item: PriceListItem) => {
    onAddItem({
      trade: item.tradeCategory,
      itemName: item.itemName,
      quantity: 1,
      unit: item.unit,
      unitPrice: item.unitPrice,
      totalPrice: item.unitPrice,
      source: 'price_list',
    });
  };

  // --- Xactimate Catalog Tab ---
  const renderXactimateCatalog = () => {
    if (xactimateCatalogLoading) return <div className="py-8 flex justify-center"><LoadingSpinner size="md" text="Loading catalog..." /></div>;
    if (xactimateCatalog.length === 0) {
      return (
        <div className="py-8 text-center text-muted-foreground">
          <Database className="h-10 w-10 mx-auto mb-3 opacity-50" />
          <p className="text-sm">No Xactimate catalog items yet.</p>
          <p className="text-xs mt-1">Items will appear here as estimates are parsed across the platform.</p>
        </div>
      );
    }

    const filtered = xactimateCatalog.filter(i => filterBySearch(i.itemName) || filterBySearch(i.tradeCategory));
    const grouped: Record<string, XactimateCatalogItem[]> = {};
    TRADE_CATEGORIES.forEach(t => { grouped[t] = filtered.filter(i => i.tradeCategory === t); });

    return (
      <Accordion type="multiple" className="w-full">
        {TRADE_CATEGORIES.map(trade => {
          const items = grouped[trade];
          if (!items || items.length === 0) return null;
          const tc = TRADE_COLORS[trade];
          return (
            <AccordionItem key={trade} value={trade}>
              <AccordionTrigger className="py-2 hover:no-underline">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: tc.border }} />
                  <span>{trade}</span>
                  <Badge variant="secondary" className="text-xs">{items.length}</Badge>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-1 pl-5">
                  {items.map(item => (
                    <div key={item.id} className="flex items-center justify-between py-1.5 px-2 rounded hover:bg-muted/50 cursor-pointer group" onClick={() => addFromCatalog(item)}>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm truncate">{item.itemName}</div>
                        <div className="text-xs text-muted-foreground">
                          ${item.unitPrice.toFixed(2)} / {item.unit}
                          {item.xactimateCode && <span className="ml-2 text-primary/60">[{item.xactimateCode}]</span>}
                          <span className="ml-2">{item.state}</span>
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100" onClick={(e) => { e.stopPropagation(); addFromCatalog(item); }}>
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>
    );
  };

  const addFromCatalog = (item: XactimateCatalogItem) => {
    onAddItem({
      trade: item.tradeCategory,
      itemName: item.itemName,
      quantity: 1,
      unit: item.unit,
      unitPrice: item.unitPrice,
      totalPrice: item.unitPrice,
      source: 'xactimate_catalog',
    });
  };

  // --- Parsed Scope Tab ---
  const renderParsedScope = () => {
    if (parsedScopeItems.length === 0) {
      return (
        <div className="py-8 text-center text-muted-foreground">
          <FileText className="h-10 w-10 mx-auto mb-3 opacity-50" />
          <p className="text-sm">No parsed items from this scope.</p>
        </div>
      );
    }

    const filtered = parsedScopeItems.filter(i => filterBySearch(i.item) || filterBySearch(i.trade));
    const grouped: Record<string, MaterialItem[]> = {};
    TRADE_CATEGORIES.forEach(t => { grouped[t] = filtered.filter(i => i.trade === t); });

    return (
      <Accordion type="multiple" className="w-full" defaultValue={Object.keys(grouped).filter(t => (grouped[t]?.length || 0) > 0)}>
        {TRADE_CATEGORIES.map(trade => {
          const items = grouped[trade];
          if (!items || items.length === 0) return null;
          const tc = TRADE_COLORS[trade];
          const tradeTotal = items.reduce((sum, i) => sum + safeNum(i.quantity) * safeNum(i.unitCost), 0);
          return (
            <AccordionItem key={trade} value={trade}>
              <AccordionTrigger className="py-2 hover:no-underline">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: tc.border }} />
                  <span>{trade}</span>
                  <Badge variant="secondary" className="text-xs">{items.length}</Badge>
                  <span className="text-xs text-muted-foreground ml-auto mr-2">${tradeTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-1 pl-5">
                  {items.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between py-1.5 px-2 rounded hover:bg-muted/50 cursor-pointer group" onClick={() => addFromParsedScope(item)}>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm truncate">
                          <span className="text-xs text-muted-foreground mr-1">#{item.lineNumber || idx + 1}</span>
                          {item.item}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {safeNum(item.quantity)} × ${safeNum(item.unitCost).toFixed(2)} = ${(safeNum(item.quantity) * safeNum(item.unitCost)).toFixed(2)}
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100" onClick={(e) => { e.stopPropagation(); addFromParsedScope(item); }}>
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>
    );
  };

  const addFromParsedScope = (item: MaterialItem) => {
    onAddItem({
      trade: item.trade,
      itemName: item.item,
      lineNumber: item.lineNumber,
      quantity: item.quantity,
      unit: 'EA',
      unitPrice: item.unitCost,
      totalPrice: item.quantity * item.unitCost,
      source: 'parsed_scope',
    });
  };

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Tag className="h-4 w-4" />
          Add Line Items
        </CardTitle>
        <div className="relative mt-2">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search items..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 h-9"
          />
        </div>
      </CardHeader>
      <CardContent className="flex-1 overflow-hidden p-0">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
          <TabsList className="grid w-full grid-cols-3 mx-4 mt-1" style={{ width: 'calc(100% - 2rem)' }}>
            <TabsTrigger value="parsed" className="text-xs">
              <FileText className="h-3.5 w-3.5 mr-1" />
              Scope
            </TabsTrigger>
            <TabsTrigger value="catalog" className="text-xs">
              <Database className="h-3.5 w-3.5 mr-1" />
              Catalog
            </TabsTrigger>
            <TabsTrigger value="pricelist" className="text-xs">
              <Tag className="h-3.5 w-3.5 mr-1" />
              Price List
            </TabsTrigger>
          </TabsList>
          <ScrollArea className="flex-1 px-4 pb-4" style={{ height: '400px' }}>
            <TabsContent value="parsed" className="mt-2">{renderParsedScope()}</TabsContent>
            <TabsContent value="catalog" className="mt-2">{renderXactimateCatalog()}</TabsContent>
            <TabsContent value="pricelist" className="mt-2">{renderPriceList()}</TabsContent>
          </ScrollArea>
        </Tabs>
      </CardContent>
    </Card>
  );
};
