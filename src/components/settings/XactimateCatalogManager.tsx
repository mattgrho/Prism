import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useMasterAdmin } from '@/hooks/useMasterAdmin';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Search, RefreshCw, EyeOff, Eye, Trash2, Database, Pencil, Check, X, Plus, Building2 } from 'lucide-react';
import { toast } from 'sonner';
import { TRADE_CATEGORIES, TRADE_COLORS } from '@/lib/constants';
import { INSURANCE_CARRIERS, getCarrierById } from '@/lib/insuranceCarriers';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

interface CatalogItem {
  id: string;
  item_name: string;
  xactimate_code: string | null;
  trade_category: string;
  unit: string;
  unit_price: number;
  state: string;
  is_blocked: boolean;
  source_type: string;
  carrier: string | null;
  created_at: string;
}

interface EditingState {
  id: string;
  item_name: string;
  xactimate_code: string;
  trade_category: string;
  unit: string;
  unit_price: string;
  state: string;
  carrier: string;
}

interface XactimateCatalogManagerProps {
  companyId: string;
  userId: string;
}

const US_STATES = [
  "AL","AK","AZ","AR","CA","CO","CT","DE","FL","GA","HI","ID","IL","IN","IA",
  "KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ",
  "NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT",
  "VA","WA","WV","WI","WY","DC"
];

export const XactimateCatalogManager = ({ companyId, userId }: XactimateCatalogManagerProps) => {
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [tradeFilter, setTradeFilter] = useState<string>('all');
  const [stateFilter, setStateFilter] = useState<string>('all');
  const [carrierFilter, setCarrierFilter] = useState<string>('all');
  const [showBlocked, setShowBlocked] = useState(false);
  const [editing, setEditing] = useState<EditingState | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newItem, setNewItem] = useState({
    item_name: '',
    xactimate_code: '',
    trade_category: 'Roof',
    unit: 'EA',
    unit_price: '',
    state: '',
    carrier: '',
  });
  const { isMasterAdmin } = useMasterAdmin(userId);

  const fetchItems = async () => {
    setIsLoading(true);
    let query = supabase
      .from('xactimate_catalog_items')
      .select('*')
      .eq('company_id', companyId)
      .order('trade_category', { ascending: true })
      .order('item_name', { ascending: true });

    if (!showBlocked) {
      query = query.eq('is_blocked', false);
    }

    const { data, error } = await query;
    if (error) {
      console.error('Error fetching catalog:', error);
      toast.error('Failed to load catalog items');
    } else {
      setItems(data || []);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchItems();
  }, [companyId, showBlocked]);

  const uniqueStates = useMemo(() => {
    const states = new Set(items.map(i => i.state).filter(Boolean));
    return Array.from(states).sort();
  }, [items]);

  const uniqueCarriers = useMemo(() => {
    const carriers = new Set(items.map(i => i.carrier).filter(Boolean) as string[]);
    return Array.from(carriers).sort();
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter(item => {
      if (tradeFilter !== 'all' && item.trade_category !== tradeFilter) return false;
      if (stateFilter !== 'all' && item.state !== stateFilter) return false;
      if (carrierFilter !== 'all') {
        if (carrierFilter === 'none' && item.carrier) return false;
        if (carrierFilter !== 'none' && item.carrier !== carrierFilter) return false;
      }
      if (search) {
        const q = search.toLowerCase();
        return (
          item.item_name.toLowerCase().includes(q) ||
          (item.xactimate_code?.toLowerCase().includes(q) ?? false)
        );
      }
      return true;
    });
  }, [items, search, tradeFilter, stateFilter, carrierFilter]);

  const handleToggleBlock = async (item: CatalogItem) => {
    if (!isMasterAdmin) {
      toast.error('Only the Master Admin can block/unblock catalog items');
      return;
    }
    const newBlocked = !item.is_blocked;
    const { error } = await supabase
      .from('xactimate_catalog_items')
      .update({ is_blocked: newBlocked })
      .eq('id', item.id);

    if (error) {
      toast.error('Failed to update item');
    } else {
      toast.success(newBlocked ? 'Item blocked' : 'Item unblocked');
      setItems(prev => prev.map(i => i.id === item.id ? { ...i, is_blocked: newBlocked } : i));
    }
  };

  const handleDelete = async (item: CatalogItem) => {
    if (!isMasterAdmin) {
      toast.error('Only the Master Admin can delete catalog items');
      return;
    }
    if (!confirm(`Permanently delete "${item.item_name}" from the catalog? This cannot be undone.`)) return;

    const { error } = await supabase
      .from('xactimate_catalog_items')
      .delete()
      .eq('id', item.id);

    if (error) {
      toast.error('Failed to delete item');
    } else {
      toast.success('Item deleted');
      setItems(prev => prev.filter(i => i.id !== item.id));
    }
  };

  const startEditing = (item: CatalogItem) => {
    setEditing({
      id: item.id,
      item_name: item.item_name,
      xactimate_code: item.xactimate_code || '',
      trade_category: item.trade_category,
      unit: item.unit,
      unit_price: item.unit_price.toFixed(2),
      state: item.state,
      carrier: item.carrier || '',
    });
  };

  const cancelEditing = () => setEditing(null);

  const saveEditing = async () => {
    if (!editing) return;
    setIsSaving(true);

    const unitPrice = parseFloat(editing.unit_price);
    if (isNaN(unitPrice)) {
      toast.error('Invalid unit price');
      setIsSaving(false);
      return;
    }

    const { error } = await supabase
      .from('xactimate_catalog_items')
      .update({
        item_name: editing.item_name.trim(),
        xactimate_code: editing.xactimate_code.trim() || null,
        trade_category: editing.trade_category,
        unit: editing.unit.trim() || 'EA',
        unit_price: unitPrice,
        state: editing.state,
        carrier: editing.carrier.trim() || null,
      })
      .eq('id', editing.id);

    if (error) {
      toast.error('Failed to save changes');
    } else {
      toast.success('Item updated');
      setItems(prev =>
        prev.map(i =>
          i.id === editing.id
            ? {
                ...i,
                item_name: editing.item_name.trim(),
                xactimate_code: editing.xactimate_code.trim() || null,
                trade_category: editing.trade_category,
                unit: editing.unit.trim() || 'EA',
                unit_price: unitPrice,
                state: editing.state,
                carrier: editing.carrier.trim() || null,
              }
            : i
        )
      );
      setEditing(null);
    }
    setIsSaving(false);
  };

  const handleAddItem = async () => {
    if (!isMasterAdmin) {
      toast.error('Only the Master Admin can add catalog items');
      return;
    }
    if (!newItem.item_name.trim()) {
      toast.error('Item name is required');
      return;
    }
    const unitPrice = parseFloat(newItem.unit_price);
    if (isNaN(unitPrice) || unitPrice < 0) {
      toast.error('Valid unit price is required');
      return;
    }
    setIsSaving(true);

    const { data, error } = await supabase
      .from('xactimate_catalog_items')
      .insert({
        company_id: companyId,
        item_name: newItem.item_name.trim(),
        xactimate_code: newItem.xactimate_code.trim() || null,
        trade_category: newItem.trade_category,
        unit: newItem.unit.trim() || 'EA',
        unit_price: unitPrice,
        state: newItem.state,
        carrier: newItem.carrier.trim() || null,
        source_type: 'manual',
        source_id: companyId,
        created_by: userId,
        is_blocked: false,
      })
      .select()
      .single();

    if (error) {
      console.error('Error adding catalog item:', error);
      toast.error('Failed to add item');
    } else if (data) {
      toast.success('Item added to catalog');
      setItems(prev => [...prev, data as CatalogItem]);
      setNewItem({ item_name: '', xactimate_code: '', trade_category: 'Roof', unit: 'EA', unit_price: '', state: '', carrier: '' });
      setIsAddDialogOpen(false);
    }
    setIsSaving(false);
  };

  const getTradeColor = (trade: string) => {
    const colors = TRADE_COLORS[trade];
    if (colors) return { backgroundColor: colors.bg, color: colors.text, borderColor: colors.border };
    return {};
  };

  if (isLoading) {
    return <LoadingSpinner size="lg" text="Loading catalog..." />;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <Database className="w-6 h-6 text-primary" />
        <h2 className="text-xl font-display font-semibold text-foreground">Xactimate Catalog</h2>
        <Badge variant="secondary" className="ml-2">{filteredItems.length} items</Badge>
      </div>
      <p className="text-sm text-muted-foreground">
        Line items auto-synced from parsed Extracta estimates. Prices update automatically when new estimates are processed.
      </p>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by name or code..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={tradeFilter} onValueChange={setTradeFilter}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="Trade" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Trades</SelectItem>
            {TRADE_CATEGORIES.map(t => (
              <SelectItem key={t} value={t}>{t}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={stateFilter} onValueChange={setStateFilter}>
          <SelectTrigger className="w-full sm:w-[140px]">
            <SelectValue placeholder="State" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All States</SelectItem>
            {uniqueStates.map(s => (
              <SelectItem key={s} value={s}>{s || '(none)'}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={carrierFilter} onValueChange={setCarrierFilter}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="Carrier" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Carriers</SelectItem>
            <SelectItem value="none">No Carrier</SelectItem>
            {uniqueCarriers.map(c => {
              const carrierInfo = getCarrierById(c);
              return (
                <SelectItem key={c} value={c}>{carrierInfo?.name || c}</SelectItem>
              );
            })}
          </SelectContent>
        </Select>
        {isMasterAdmin && (
          <Button
            variant={showBlocked ? 'default' : 'outline'}
            size="sm"
            onClick={() => setShowBlocked(!showBlocked)}
            className="whitespace-nowrap"
          >
            {showBlocked ? <Eye className="w-4 h-4 mr-1" /> : <EyeOff className="w-4 h-4 mr-1" />}
            {showBlocked ? 'Showing All' : 'Show Blocked'}
          </Button>
        )}
        <Button variant="outline" size="sm" onClick={fetchItems} className="whitespace-nowrap">
          <RefreshCw className="w-4 h-4 mr-1" /> Refresh
        </Button>
        {isMasterAdmin && (
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="whitespace-nowrap">
                <Plus className="w-4 h-4 mr-1" /> Add Item
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[480px]">
              <DialogHeader>
                <DialogTitle>Add Catalog Item</DialogTitle>
              </DialogHeader>
              <div className="grid gap-4 py-2">
                <div className="grid gap-2">
                  <Label htmlFor="add-item-name">Item Name *</Label>
                  <Input
                    id="add-item-name"
                    value={newItem.item_name}
                    onChange={e => setNewItem({ ...newItem, item_name: e.target.value })}
                    placeholder="e.g. Laminated comp. shingle rfg."
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="grid gap-2">
                    <Label htmlFor="add-xact-code">Xactimate Code</Label>
                    <Input
                      id="add-xact-code"
                      value={newItem.xactimate_code}
                      onChange={e => setNewItem({ ...newItem, xactimate_code: e.target.value })}
                      placeholder="e.g. 12"
                      className="font-mono"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label>Trade Category *</Label>
                    <Select value={newItem.trade_category} onValueChange={v => setNewItem({ ...newItem, trade_category: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {TRADE_CATEGORIES.map(t => (
                          <SelectItem key={t} value={t}>{t}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="grid gap-2">
                    <Label htmlFor="add-unit">Unit</Label>
                    <Input
                      id="add-unit"
                      value={newItem.unit}
                      onChange={e => setNewItem({ ...newItem, unit: e.target.value })}
                      placeholder="EA"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="add-price">Unit Price *</Label>
                    <Input
                      id="add-price"
                      value={newItem.unit_price}
                      onChange={e => setNewItem({ ...newItem, unit_price: e.target.value })}
                      placeholder="0.00"
                      type="number"
                      step="0.01"
                      className="font-mono"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label>State</Label>
                    <Select value={newItem.state || '__none__'} onValueChange={v => setNewItem({ ...newItem, state: v === '__none__' ? '' : v })}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">(none)</SelectItem>
                        {US_STATES.map(s => (
                          <SelectItem key={s} value={s}>{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid gap-2">
                  <Label className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-primary" />
                    Insurance Carrier
                  </Label>
                  <Select value={newItem.carrier || '__none__'} onValueChange={v => setNewItem({ ...newItem, carrier: v === '__none__' ? '' : v })}>
                    <SelectTrigger><SelectValue placeholder="Select carrier..." /></SelectTrigger>
                    <SelectContent className="max-h-[200px]">
                      <SelectItem value="__none__">(none)</SelectItem>
                      {INSURANCE_CARRIERS.map(c => (
                        <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={handleAddItem} disabled={isSaving} className="mt-2">
                  {isSaving ? 'Adding...' : 'Add to Catalog'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Table */}
      {filteredItems.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <Database className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p className="font-medium">No catalog items found</p>
          <p className="text-sm mt-1">Items are automatically added when Extracta estimates are saved.</p>
        </div>
      ) : (
        <div className="border border-border rounded-lg overflow-auto max-h-[60vh]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="sticky top-0 bg-muted">Item Name</TableHead>
                <TableHead className="sticky top-0 bg-muted">Code</TableHead>
                <TableHead className="sticky top-0 bg-muted">Trade</TableHead>
                <TableHead className="sticky top-0 bg-muted">Unit</TableHead>
                <TableHead className="sticky top-0 bg-muted text-right">Unit Price</TableHead>
                <TableHead className="sticky top-0 bg-muted">State</TableHead>
                <TableHead className="sticky top-0 bg-muted">Carrier</TableHead>
                {isMasterAdmin && (
                  <TableHead className="sticky top-0 bg-muted text-center">Actions</TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredItems.map(item => {
                const isEditing = editing?.id === item.id;

                if (isEditing && editing) {
                  return (
                    <TableRow key={item.id} className="bg-accent/30">
                      <TableCell>
                        <Input
                          value={editing.item_name}
                          onChange={e => setEditing({ ...editing, item_name: e.target.value })}
                          className="h-8 text-sm"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          value={editing.xactimate_code}
                          onChange={e => setEditing({ ...editing, xactimate_code: e.target.value })}
                          className="h-8 text-sm w-24 font-mono"
                          placeholder="—"
                        />
                      </TableCell>
                      <TableCell>
                        <Select
                          value={editing.trade_category}
                          onValueChange={v => setEditing({ ...editing, trade_category: v })}
                        >
                          <SelectTrigger className="h-8 text-xs w-[140px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {TRADE_CATEGORIES.map(t => (
                              <SelectItem key={t} value={t}>{t}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <Input
                          value={editing.unit}
                          onChange={e => setEditing({ ...editing, unit: e.target.value })}
                          className="h-8 text-sm w-16"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          value={editing.unit_price}
                          onChange={e => setEditing({ ...editing, unit_price: e.target.value })}
                          className="h-8 text-sm w-24 text-right font-mono"
                          type="number"
                          step="0.01"
                        />
                      </TableCell>
                      <TableCell>
                        <Select
                          value={editing.state || '__none__'}
                          onValueChange={v => setEditing({ ...editing, state: v === '__none__' ? '' : v })}
                        >
                          <SelectTrigger className="h-8 text-xs w-[80px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__none__">(none)</SelectItem>
                            {US_STATES.map(s => (
                              <SelectItem key={s} value={s}>{s}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <Select
                          value={editing.carrier || '__none__'}
                          onValueChange={v => setEditing({ ...editing, carrier: v === '__none__' ? '' : v })}
                        >
                          <SelectTrigger className="h-8 text-xs w-[140px]">
                            <SelectValue placeholder="None" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__none__">(none)</SelectItem>
                            {INSURANCE_CARRIERS.map(c => (
                              <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={saveEditing}
                            disabled={isSaving}
                            className="text-green-600 hover:text-green-700"
                            title="Save"
                          >
                            <Check className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={cancelEditing}
                            disabled={isSaving}
                            title="Cancel"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                }

                return (
                  <TableRow key={item.id} className={item.is_blocked ? 'opacity-50' : ''}>
                    <TableCell className="font-medium max-w-[250px] truncate" title={item.item_name}>
                      {item.item_name}
                      {item.is_blocked && (
                        <Badge variant="destructive" className="ml-2 text-[10px]">Blocked</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground font-mono">
                      {item.xactimate_code || '—'}
                    </TableCell>
                    <TableCell>
                      <span
                        className="px-2 py-0.5 rounded-full text-xs font-medium border"
                        style={getTradeColor(item.trade_category)}
                      >
                        {item.trade_category}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm">{item.unit}</TableCell>
                    <TableCell className="text-right font-mono text-sm">
                      ${item.unit_price.toFixed(2)}
                    </TableCell>
                    <TableCell className="text-sm">{item.state || '—'}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {item.carrier ? (getCarrierById(item.carrier)?.name || item.carrier) : '—'}
                    </TableCell>
                    {isMasterAdmin && (
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => startEditing(item)}
                            title="Edit"
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleToggleBlock(item)}
                            title={item.is_blocked ? 'Unblock' : 'Block'}
                          >
                            {item.is_blocked ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(item)}
                            className="text-destructive hover:text-destructive"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
};
