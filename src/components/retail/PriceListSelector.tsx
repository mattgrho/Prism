import { useState } from 'react';
import { Plus, Search, Package, Tag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { PriceList, PriceListItem, RetailLineItem } from '@/types/retail';
import { TRADE_CATEGORIES, TRADE_COLORS, TradeCategory } from '@/lib/constants';

interface PriceListSelectorProps {
  priceList: PriceList | null;
  onAddItem: (item: Omit<RetailLineItem, 'id'>) => void;
  isLoading: boolean;
  onCreatePriceList: () => void;
}

export const PriceListSelector = ({
  priceList,
  onAddItem,
  isLoading,
  onCreatePriceList,
}: PriceListSelectorProps) => {
  const [searchQuery, setSearchQuery] = useState('');

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-8 flex justify-center">
          <LoadingSpinner size="md" text="Loading price list..." />
        </CardContent>
      </Card>
    );
  }

  if (!priceList) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <Package className="h-10 w-10 mx-auto mb-3 text-muted-foreground" />
          <p className="text-sm text-muted-foreground mb-4">
            No price list found for your company. Create one with default materials?
          </p>
          <Button onClick={onCreatePriceList}>
            <Plus className="h-4 w-4 mr-2" />
            Create Default Price List
          </Button>
        </CardContent>
      </Card>
    );
  }

  // Filter and group items
  const filteredItems = priceList.items.filter((item) =>
    item.itemName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.tradeCategory.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const groupedByTrade: Record<TradeCategory, PriceListItem[]> = {} as any;
  TRADE_CATEGORIES.forEach((trade) => {
    groupedByTrade[trade] = filteredItems.filter((item) => item.tradeCategory === trade);
  });

  const handleAddItem = (item: PriceListItem, quantity: number = 1) => {
    const newItem: Omit<RetailLineItem, 'id'> = {
      trade: item.tradeCategory,
      itemName: item.itemName,
      quantity,
      unit: item.unit,
      unitCost: item.unitPrice, // Cost starts same as price list price
      unitPrice: item.unitPrice, // Can be edited by user
      totalCost: quantity * item.unitPrice,
      totalPrice: quantity * item.unitPrice,
      isLabor: item.isLabor,
    };
    onAddItem(newItem);
  };

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Tag className="h-4 w-4" />
          Add from Price List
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
        <ScrollArea className="h-[400px] px-4 pb-4">
          <Accordion type="multiple" className="w-full" defaultValue={['Roof']}>
            {TRADE_CATEGORIES.map((trade) => {
              const items = groupedByTrade[trade];
              if (items.length === 0) return null;
              const tradeColors = TRADE_COLORS[trade];

              return (
                <AccordionItem key={trade} value={trade}>
                  <AccordionTrigger className="py-2 hover:no-underline">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: tradeColors.border }}
                      />
                      <span>{trade}</span>
                      <Badge variant="secondary" className="text-xs">
                        {items.length}
                      </Badge>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-1 pl-5">
                      {items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between py-1.5 px-2 rounded hover:bg-muted/50 cursor-pointer group"
                          onClick={() => handleAddItem(item)}
                        >
                          <div className="flex-1 min-w-0">
                            <div className="text-sm truncate flex items-center gap-1">
                              {item.itemName}
                              {item.isLabor && (
                                <Badge variant="outline" className="text-[10px] px-1 py-0">
                                  Labor
                                </Badge>
                              )}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              ${item.unitPrice.toFixed(2)} / {item.unit}
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleAddItem(item);
                            }}
                          >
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
        </ScrollArea>
      </CardContent>
    </Card>
  );
};