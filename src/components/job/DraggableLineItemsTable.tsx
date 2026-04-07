import { useMemo } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, ArrowUpDown } from 'lucide-react';
import { MaterialItem, TradeCategory, TRADE_CATEGORIES, TRADE_COLORS, safeNum } from '@/lib/constants';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';

interface DraggableLineItemsTableProps {
  materials: MaterialItem[];
  onReorder: (newMaterials: MaterialItem[]) => void;
  onTradeChange: (index: number, newTrade: TradeCategory) => void;
  onExclusionToggle: (index: number) => void;
  onSortByTrade: () => void;
  customTrades?: Array<{ name: string; color_bg: string; color_text: string; color_border: string }>;
}

interface SortableRowProps {
  item: MaterialItem;
  index: number;
  id: string;
  onTradeChange: (newTrade: TradeCategory) => void;
  onExclusionToggle: () => void;
  customTrades?: Array<{ name: string; color_bg: string; color_text: string; color_border: string }>;
}

const SortableRow = ({ item, index, id, onTradeChange, onExclusionToggle, customTrades = [] }: SortableRowProps) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 1000 : 'auto',
  };

  const qty = safeNum(item.quantity);
  const unitCost = safeNum(item.unitCost);
  const rcv = qty * unitCost;
  const opAmount = safeNum(item.opAmount);
  const depreciationAmount = safeNum(item.depreciationAmount);
  const isNonRecoverable = item.isNonRecoverableDepreciation ?? false;
  const lineNumber = item.lineNumber || String(index + 1);
  const isExcluded = item.excluded ?? false;
  const customMatch = customTrades.find(ct => ct.name === item.trade);
  const tradeColor = TRADE_COLORS[item.trade] || (customMatch ? { bg: customMatch.color_bg, text: customMatch.color_text, border: customMatch.color_border } : TRADE_COLORS['Miscellaneous']);
  const structureLabel = item.structureId || '';

  return (
    <tr
      ref={setNodeRef}
      style={{
        ...style,
        backgroundColor: isExcluded ? undefined : tradeColor.bg,
      }}
      className={`border-b border-border hover:brightness-95 transition-colors ${isExcluded ? 'opacity-40 line-through bg-muted/50' : ''} ${isDragging ? 'shadow-lg ring-2 ring-primary/20' : ''}`}
    >
      <td className="py-2 pr-1">
        <button
          {...attributes}
          {...listeners}
          className="cursor-grab active:cursor-grabbing p-1 hover:bg-muted rounded touch-none"
          title="Drag to reorder"
        >
          <GripVertical className="w-4 h-4 text-muted-foreground" />
        </button>
      </td>
      <td className="py-2 pr-2">
        <Checkbox
          checked={!isExcluded}
          onCheckedChange={onExclusionToggle}
          className="h-4 w-4 border-border"
        />
      </td>
      <td className="py-2 pr-2 font-mono text-xs" style={{ color: '#374151' }}>{lineNumber}</td>
      <td 
        className={`py-2 pr-2 max-w-[180px] truncate text-sm font-medium ${isExcluded ? 'text-muted-foreground' : ''}`}
        style={!isExcluded ? { color: '#111827' } : undefined}
        title={item.item || ''}
      >
        {item.item}
      </td>
      <td className="py-2 pr-2">
        <Select
          value={item.trade}
          onValueChange={(value) => onTradeChange(value as TradeCategory)}
          disabled={isExcluded}
        >
          <SelectTrigger className="h-7 text-xs w-[110px] border-border bg-background/50 px-2">
            <SelectValue>
              <span
                className="px-2 py-0.5 rounded text-xs font-semibold"
                style={{
                  backgroundColor: isExcluded ? 'hsl(var(--muted))' : tradeColor.bg,
                  color: isExcluded ? 'hsl(var(--muted-foreground))' : tradeColor.text,
                  border: `1px solid ${isExcluded ? 'hsl(var(--border))' : tradeColor.border}`,
                }}
              >
                {item.trade}
              </span>
            </SelectValue>
          </SelectTrigger>
          <SelectContent className="bg-card border shadow-lg z-50">
            {TRADE_CATEGORIES.map((trade) => {
              const color = TRADE_COLORS[trade];
              return (
                <SelectItem key={trade} value={trade} className="text-xs cursor-pointer">
                  <span
                    className="px-2 py-0.5 rounded text-xs font-semibold"
                    style={{
                      backgroundColor: color.bg,
                      color: color.text,
                      border: `1px solid ${color.border}`,
                    }}
                  >
                    {trade}
                  </span>
                </SelectItem>
              );
            })}
            {customTrades.map((ct) => (
              <SelectItem key={ct.name} value={ct.name} className="text-xs cursor-pointer">
                <span
                  className="px-2 py-0.5 rounded text-xs font-semibold"
                  style={{
                    backgroundColor: ct.color_bg,
                    color: ct.color_text,
                    border: `1px solid ${ct.color_border}`,
                  }}
                >
                  {ct.name}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </td>
      <td className="py-2 pr-2 text-right font-mono text-sm" style={{ color: '#111827' }}>{qty.toFixed(2)}</td>
      <td className="py-2 pr-2 text-right font-mono text-sm" style={{ color: '#111827' }}>${unitCost.toFixed(2)}</td>
      <td className="py-2 pr-2 text-right font-mono text-sm font-bold" style={{ color: '#111827' }}>${rcv.toFixed(2)}</td>
      <td className={`py-2 pr-2 text-right font-mono text-sm font-medium ${isNonRecoverable ? 'text-destructive' : 'text-amber-600'}`}>
        {depreciationAmount > 0 ? (
          isNonRecoverable ? `<$${depreciationAmount.toFixed(2)}>` : `($${depreciationAmount.toFixed(2)})`
        ) : '—'}
      </td>
      <td className="py-2 text-right font-mono text-sm font-medium text-primary">
        {opAmount > 0 ? `$${opAmount.toFixed(2)}` : '—'}
      </td>
      {structureLabel && (
        <td className="py-2 text-right text-xs text-muted-foreground">
          {structureLabel}
        </td>
      )}
    </tr>
  );
};

export const DraggableLineItemsTable = ({
  materials,
  onReorder,
  onTradeChange,
  onExclusionToggle,
  onSortByTrade,
  customTrades = [],
}: DraggableLineItemsTableProps) => {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Create stable IDs for each item
  const itemIds = useMemo(() => 
    materials.map((_, idx) => `line-item-${idx}`),
    [materials.length]
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = itemIds.indexOf(active.id as string);
      const newIndex = itemIds.indexOf(over.id as string);

      const newMaterials = arrayMove([...materials], oldIndex, newIndex);
      onReorder(newMaterials);
      toast.info('Line item reordered');
    }
  };

  // Check if any items have structure assignments
  const hasStructures = materials.some(item => item.structureId);

  if (materials.length === 0) {
    return (
      <p className="text-muted-foreground text-sm py-4 text-center">
        No line items parsed yet. Upload and parse an estimate first.
      </p>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <div className="mb-3 flex items-center justify-end">
        <Button
          variant="outline"
          size="sm"
          onClick={onSortByTrade}
          className="text-xs gap-1"
        >
          <ArrowUpDown className="w-3 h-3" />
          Sort by Trade
        </Button>
      </div>
      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            <tr className="border-b border-border text-left">
              <th className="py-3 px-2 font-semibold text-foreground w-8" title="Drag to reorder">
                <GripVertical className="w-4 h-4 text-muted-foreground" />
              </th>
              <th className="py-3 px-2 font-semibold text-foreground w-10">
                <span title="Include in breakdown">✓</span>
              </th>
              <th className="py-3 px-2 font-semibold text-foreground w-12">Ln#</th>
              <th className="py-3 px-2 font-semibold text-foreground">Line Item</th>
              <th className="py-3 px-2 font-semibold text-foreground">Trade</th>
              <th className="py-3 px-2 font-semibold text-foreground text-right">Qty</th>
              <th className="py-3 px-2 font-semibold text-foreground text-right">Unit Cost</th>
              <th className="py-3 px-2 font-semibold text-foreground text-right">RCV</th>
              <th className="py-3 px-2 font-semibold text-foreground text-right" title="Depreciation: ( ) = Recoverable, < > = Non-Recoverable">DEP</th>
              <th className="py-3 px-2 font-semibold text-foreground text-right">O&P</th>
              {hasStructures && (
                <th className="py-3 px-2 font-semibold text-foreground text-right">Structure</th>
              )}
            </tr>
          </thead>
          <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
            <tbody>
              {materials.map((item, idx) => (
                <SortableRow
                  key={itemIds[idx]}
                  id={itemIds[idx]}
                  item={item}
                  index={idx}
                  onTradeChange={(newTrade) => onTradeChange(idx, newTrade)}
                  onExclusionToggle={() => onExclusionToggle(idx)}
                  customTrades={customTrades}
                />
              ))}
            </tbody>
          </SortableContext>
        </table>
      </div>
      <p className="text-xs text-muted-foreground mt-3">
        DEP: <span className="text-amber-600 font-medium">($X.XX)</span> = Recoverable | <span className="text-destructive font-medium">&lt;$X.XX&gt;</span> = Non-Recoverable
      </p>
    </DndContext>
  );
};
