import { useState } from 'react';
import { LayoutTemplate, Plus, Pencil, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { useRoofTemplates, CustomTemplateItem, QUANTITY_SOURCE_OPTIONS } from '@/hooks/useRoofTemplates';
import { TRADE_CATEGORIES } from '@/lib/constants';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

const EMPTY_ITEM: CustomTemplateItem = {
  itemName: '',
  trade: 'Roof',
  unit: 'sq',
  isLabor: false,
  quantitySource: 'roof_squares_waste',
  fixedQuantity: 1,
  description: '',
};

interface RoofTemplateManagerProps {
  companyId: string;
  userId: string;
}

export const RoofTemplateManager = ({ companyId, userId }: RoofTemplateManagerProps) => {
  const { templates, loading, saveTemplate, deleteTemplate } = useRoofTemplates(companyId);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [items, setItems] = useState<CustomTemplateItem[]>([]);
  const [expandedTemplate, setExpandedTemplate] = useState<string | null>(null);

  const openNew = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setItems([{ ...EMPTY_ITEM }]);
    setDialogOpen(true);
  };

  const openEdit = (t: typeof templates[0]) => {
    setEditingId(t.id);
    setName(t.name);
    setDescription(t.description);
    setItems(t.items.length > 0 ? [...t.items] : [{ ...EMPTY_ITEM }]);
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!name.trim() || !companyId || !userId) return;
    const validItems = items.filter((i) => i.itemName.trim());
    if (validItems.length === 0) return;

    await saveTemplate(
      {
        companyId: companyId,
        createdBy: userId,
        name: name.trim(),
        description: description.trim(),
        items: validItems,
      },
      editingId || undefined
    );
    setDialogOpen(false);
  };

  const updateItem = (idx: number, changes: Partial<CustomTemplateItem>) => {
    setItems((prev) => prev.map((item, i) => (i === idx ? { ...item, ...changes } : item)));
  };

  const removeItem = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const addItem = () => {
    setItems((prev) => [...prev, { ...EMPTY_ITEM }]);
  };

  if (loading) return <LoadingSpinner size="md" text="Loading templates..." />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <LayoutTemplate className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-display font-semibold text-foreground">Roof Templates</h2>
        </div>
        <Button onClick={openNew} size="sm">
          <Plus className="h-4 w-4 mr-1" /> New Template
        </Button>
      </div>

      <p className="text-sm text-muted-foreground">
        Create reusable roof templates with measurement-based quantity formulas. These appear alongside built-in templates in Axiom.
      </p>

      {templates.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-8 text-center text-muted-foreground">
            <LayoutTemplate className="h-10 w-10 mx-auto mb-3 opacity-40" />
            <p className="text-sm">No custom templates yet. Click "New Template" to create one.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {templates.map((t) => (
            <Card key={t.id}>
              <CardHeader
                className="py-3 px-4 cursor-pointer"
                onClick={() => setExpandedTemplate(expandedTemplate === t.id ? null : t.id)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-sm font-medium">{t.name}</CardTitle>
                    {t.description && (
                      <p className="text-xs text-muted-foreground mt-0.5">{t.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <Badge variant="secondary" className="text-[10px]">
                      {t.items.length} items
                    </Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 w-7 p-0"
                      onClick={(e) => { e.stopPropagation(); openEdit(t); }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Template</AlertDialogTitle>
                          <AlertDialogDescription>
                            Delete "{t.name}"? This cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => deleteTemplate(t.id)}>Delete</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                    {expandedTemplate === t.id ? (
                      <ChevronUp className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    )}
                  </div>
                </div>
              </CardHeader>
              {expandedTemplate === t.id && (
                <CardContent className="pt-0 px-4 pb-3">
                  <div className="rounded-lg bg-muted/50 p-3">
                    <div className="grid grid-cols-[1fr_80px_60px_140px] gap-2 text-[10px] font-medium text-muted-foreground mb-1.5">
                      <span>Item Name</span>
                      <span>Trade</span>
                      <span>Unit</span>
                      <span>Qty Source</span>
                    </div>
                    {t.items.map((item, idx) => (
                      <div key={idx} className="grid grid-cols-[1fr_80px_60px_140px] gap-2 text-xs py-1 border-t border-border/50">
                        <span className="font-medium">{item.itemName}</span>
                        <span>{item.trade}</span>
                        <span>{item.unit}</span>
                        <span className="text-muted-foreground">
                          {item.quantitySource === 'fixed'
                            ? `Fixed: ${item.fixedQuantity}`
                            : QUANTITY_SOURCE_OPTIONS.find((o) => o.value === item.quantitySource)?.label || item.quantitySource}
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* Template Editor Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <LayoutTemplate className="h-5 w-5 text-primary" />
              {editingId ? 'Edit Template' : 'New Roof Template'}
            </DialogTitle>
            <DialogDescription>
              Define items with quantity formulas based on EagleView measurements.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3">
              <div>
                <Label htmlFor="template-name">Template Name</Label>
                <Input
                  id="template-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., TPO Flat Roof"
                />
              </div>
              <div>
                <Label htmlFor="template-desc">Description</Label>
                <Textarea
                  id="template-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief description of this template..."
                  rows={2}
                />
              </div>
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <Label className="text-sm font-semibold">Line Items</Label>
              <Button variant="outline" size="sm" onClick={addItem}>
                <Plus className="h-3.5 w-3.5 mr-1" /> Add Item
              </Button>
            </div>

            <ScrollArea className="max-h-[340px] pr-2">
              <div className="space-y-3">
                {items.map((item, idx) => (
                  <Card key={idx} className="p-3">
                    <div className="grid grid-cols-[1fr_auto] gap-2">
                      <div className="space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <Label className="text-[10px]">Item Name</Label>
                            <Input
                              value={item.itemName}
                              onChange={(e) => updateItem(idx, { itemName: e.target.value })}
                              placeholder="e.g., TPO Membrane"
                              className="h-8 text-xs"
                            />
                          </div>
                          <div>
                            <Label className="text-[10px]">Trade</Label>
                            <Select value={item.trade} onValueChange={(v) => updateItem(idx, { trade: v })}>
                              <SelectTrigger className="h-8 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {TRADE_CATEGORIES.map((tc) => (
                                  <SelectItem key={tc} value={tc}>{tc}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <Label className="text-[10px]">Unit</Label>
                            <Select value={item.unit} onValueChange={(v) => updateItem(idx, { unit: v })}>
                              <SelectTrigger className="h-8 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {['sq', 'lf', 'each', 'sq ft'].map((u) => (
                                  <SelectItem key={u} value={u}>{u}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-[10px]">Quantity Source</Label>
                            <Select value={item.quantitySource} onValueChange={(v) => updateItem(idx, { quantitySource: v })}>
                              <SelectTrigger className="h-8 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {QUANTITY_SOURCE_OPTIONS.map((opt) => (
                                  <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          {item.quantitySource === 'fixed' ? (
                            <div>
                              <Label className="text-[10px]">Quantity</Label>
                              <Input
                                type="number"
                                value={item.fixedQuantity ?? 1}
                                onChange={(e) => updateItem(idx, { fixedQuantity: parseFloat(e.target.value) || 0 })}
                                className="h-8 text-xs"
                                min={0}
                                step={0.1}
                              />
                            </div>
                          ) : (
                            <div className="flex items-end pb-1">
                              <div className="flex items-center gap-1.5">
                                <Switch
                                  checked={item.isLabor}
                                  onCheckedChange={(v) => updateItem(idx, { isLabor: v })}
                                  className="scale-75"
                                />
                                <Label className="text-[10px]">Labor</Label>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-start pt-4">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                          onClick={() => removeItem(idx)}
                          disabled={items.length <= 1}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </ScrollArea>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={!name.trim() || items.filter((i) => i.itemName.trim()).length === 0}>
              {editingId ? 'Update Template' : 'Create Template'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
