import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, DollarSign, Loader2 } from 'lucide-react';
import { TRADE_CATEGORIES, TradeCategory, EG_PRIMARY_PURPLE, TRADE_COLORS } from '@/lib/constants';
import { usePriceList } from '@/hooks/usePriceList';
import { PriceListItem, DEFAULT_ROOF_MATERIALS } from '@/types/retail';
interface Company {
  id: string;
  name: string;
}
export const PriceListManager = () => {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>('');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PriceListItem | null>(null);
  const [filterCategory, setFilterCategory] = useState<TradeCategory | 'all'>('all');

  // Form state for add/edit
  const [formItemName, setFormItemName] = useState('');
  const [formUnit, setFormUnit] = useState('');
  const [formUnitPrice, setFormUnitPrice] = useState('');
  const [formTradeCategory, setFormTradeCategory] = useState<TradeCategory>('Roof');
  const [formIsLabor, setFormIsLabor] = useState(false);
  const {
    priceLists,
    currentPriceList,
    isLoading,
    createDefaultPriceList,
    updatePriceListItem,
    addPriceListItem,
    deletePriceListItem
  } = usePriceList(selectedCompanyId);
  useEffect(() => {
    fetchCompanies();
  }, []);
  const fetchCompanies = async () => {
    const {
      data,
      error
    } = await supabase.from('companies').select('id, name').order('name');
    if (error) {
      console.error('Error fetching companies:', error);
      return;
    }
    setCompanies(data || []);
    if (data && data.length > 0 && !selectedCompanyId) {
      setSelectedCompanyId(data[0].id);
    }
  };
  const resetForm = () => {
    setFormItemName('');
    setFormUnit('');
    setFormUnitPrice('');
    setFormTradeCategory('Roof');
    setFormIsLabor(false);
    setEditingItem(null);
  };
  const handleOpenAddDialog = () => {
    resetForm();
    setIsAddDialogOpen(true);
  };
  const handleOpenEditDialog = (item: PriceListItem) => {
    setEditingItem(item);
    setFormItemName(item.itemName);
    setFormUnit(item.unit);
    setFormUnitPrice(item.unitPrice.toString());
    setFormTradeCategory(item.tradeCategory);
    setFormIsLabor(item.isLabor);
    setIsAddDialogOpen(true);
  };
  const handleSaveItem = async () => {
    if (!formItemName.trim() || !formUnit.trim() || !formUnitPrice) {
      toast.error('Please fill in all fields');
      return;
    }
    const unitPrice = parseFloat(formUnitPrice);
    if (isNaN(unitPrice) || unitPrice < 0) {
      toast.error('Please enter a valid price');
      return;
    }
    if (editingItem) {
      const {
        error
      } = await updatePriceListItem(editingItem.id, {
        itemName: formItemName.trim(),
        unit: formUnit.trim(),
        unitPrice,
        tradeCategory: formTradeCategory,
        isLabor: formIsLabor
      });
      if (!error) {
        toast.success('Item updated');
        setIsAddDialogOpen(false);
        resetForm();
      }
    } else if (currentPriceList) {
      const {
        error
      } = await addPriceListItem(currentPriceList.id, {
        itemName: formItemName.trim(),
        unit: formUnit.trim(),
        unitPrice,
        tradeCategory: formTradeCategory,
        isLabor: formIsLabor
      });
      if (!error) {
        setIsAddDialogOpen(false);
        resetForm();
      }
    }
  };
  const handleDeleteItem = async (itemId: string) => {
    if (confirm('Are you sure you want to delete this item?')) {
      await deletePriceListItem(itemId);
    }
  };
  const handleCreateDefaultList = async () => {
    await createDefaultPriceList();
  };
  const filteredItems = currentPriceList?.items.filter(item => filterCategory === 'all' || item.tradeCategory === filterCategory) || [];
  const groupedItems = TRADE_CATEGORIES.reduce((acc, category) => {
    acc[category] = filteredItems.filter(item => item.tradeCategory === category);
    return acc;
  }, {} as Record<TradeCategory, PriceListItem[]>);
  if (companies.length === 0) {
    return <div className="bg-card p-6 rounded-xl shadow-xl">
        <p className="text-muted-foreground">Please create a company first in the Companies tab.</p>
      </div>;
  }
  return <div className="space-y-6">
      {/* Company Selector */}
      <div className="bg-card p-6 rounded-xl shadow-xl">
        <div className="flex items-center gap-2 mb-4">
          <DollarSign className="w-6 h-6 text-primary" />
          <h2 className="text-xl font-semibold text-foreground">Company Price List</h2>
        </div>
        
        <div className="flex flex-col md:flex-row gap-4 items-start md:items-end">
          <div className="w-full md:w-64">
            <Label className="text-sm text-muted-foreground mb-1 block">Select Company</Label>
            <Select value={selectedCompanyId} onValueChange={setSelectedCompanyId}>
              <SelectTrigger>
                <SelectValue placeholder="Select a company" />
              </SelectTrigger>
              <SelectContent>
                {companies.map(company => <SelectItem key={company.id} value={company.id}>
                    {company.name}
                  </SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {!currentPriceList && !isLoading && <Button onClick={handleCreateDefaultList} className="bg-primary text-primary-foreground hover:bg-primary/90">
              <Plus className="w-4 h-4 mr-2" />
              Create Default Price List
            </Button>}
        </div>
      </div>

      {isLoading ? <div className="bg-card p-6 rounded-xl shadow-xl flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div> : currentPriceList ? <div className="bg-card p-6 rounded-xl shadow-xl">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
            <div className="flex items-center gap-4">
              <h3 className="text-lg font-semibold text-foreground">{currentPriceList.name}</h3>
              <span className="text-sm text-muted-foreground">
                {currentPriceList.items.length} items
              </span>
            </div>
            
            <div className="flex items-center gap-3">
              <Select value={filterCategory} onValueChange={val => setFilterCategory(val as TradeCategory | 'all')}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Filter by trade" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Trades</SelectItem>
                  {TRADE_CATEGORIES.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                </SelectContent>
              </Select>

              <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                <DialogTrigger asChild>
                  <Button onClick={handleOpenAddDialog} className="bg-primary text-primary-foreground hover:bg-primary/90 font-sans text-base">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Item
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>{editingItem ? 'Edit Item' : 'Add New Item'}</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 mt-4">
                    <div>
                      <Label>Item Name</Label>
                      <Input value={formItemName} onChange={e => setFormItemName(e.target.value)} placeholder="e.g., 30 Year Architectural Shingles" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Unit</Label>
                        <Input value={formUnit} onChange={e => setFormUnit(e.target.value)} placeholder="e.g., sq, lf, ea" />
                      </div>
                      <div>
                        <Label>Unit Price ($)</Label>
                        <Input type="number" step="0.01" min="0" value={formUnitPrice} onChange={e => setFormUnitPrice(e.target.value)} placeholder="0.00" />
                      </div>
                    </div>
                    <div>
                      <Label>Trade Category</Label>
                      <Select value={formTradeCategory} onValueChange={val => setFormTradeCategory(val as TradeCategory)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {TRADE_CATEGORIES.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch id="isLabor" checked={formIsLabor} onCheckedChange={setFormIsLabor} />
                      <Label htmlFor="isLabor">This is a labor item</Label>
                    </div>
                    <div className="flex justify-end gap-2 pt-4">
                      <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button onClick={handleSaveItem} className="bg-primary text-primary-foreground hover:bg-primary/90">
                        {editingItem ? 'Save Changes' : 'Add Item'}
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {filteredItems.length === 0 ? <p className="text-muted-foreground text-sm">No items found. Add items to build your price list.</p> : filterCategory === 'all' ?
      // Show grouped by category
      <div className="space-y-6">
              {TRADE_CATEGORIES.map(category => {
          const items = groupedItems[category];
          if (items.length === 0) return null;
          const tradeColor = TRADE_COLORS[category] || {
            bg: 'hsl(0 0% 95%)',
            text: 'hsl(0 0% 35%)',
            border: 'hsl(0 0% 70%)'
          };
          return <div key={category}>
                    <div className="flex items-center gap-2 mb-3 px-3 py-2 rounded-lg" style={{
              backgroundColor: tradeColor.bg
            }}>
                      <div className="w-3 h-3 rounded-full" style={{
                backgroundColor: tradeColor.text
              }} />
                      <h4 className="font-semibold" style={{
                color: tradeColor.text
              }}>{category}</h4>
                      <span className="text-sm text-muted-foreground">({items.length})</span>
                    </div>
                    <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Item Name</TableHead>
                          <TableHead className="w-24 hidden sm:table-cell">Unit</TableHead>
                          <TableHead className="w-32 text-right">Price</TableHead>
                          <TableHead className="w-24 text-center hidden sm:table-cell">Labor</TableHead>
                          <TableHead className="w-24"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {items.map(item => <TableRow key={item.id}>
                            <TableCell className="font-medium">{item.itemName}</TableCell>
                            <TableCell className="hidden sm:table-cell">{item.unit}</TableCell>
                            <TableCell className="text-right">${item.unitPrice.toFixed(2)}</TableCell>
                            <TableCell className="text-center hidden sm:table-cell">
                              {item.isLabor && <span className="text-xs bg-accent/20 px-2 py-0.5 rounded">Labor</span>}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1 justify-end">
                                <Button variant="ghost" size="sm" onClick={() => handleOpenEditDialog(item)}>
                                  <Pencil className="w-4 h-4" />
                                </Button>
                                <Button variant="ghost" size="sm" onClick={() => handleDeleteItem(item.id)} className="text-destructive hover:text-destructive">
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>)}
                      </TableBody>
                    </Table>
                    </div>
                  </div>;
        })}
            </div> :
      // Show flat list when filtered
      <div className="overflow-x-auto">
      <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item Name</TableHead>
                  <TableHead className="w-24 hidden sm:table-cell">Unit</TableHead>
                  <TableHead className="w-32 text-right">Price</TableHead>
                  <TableHead className="w-24 text-center hidden sm:table-cell">Labor</TableHead>
                  <TableHead className="w-24"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredItems.map(item => <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.itemName}</TableCell>
                    <TableCell className="hidden sm:table-cell">{item.unit}</TableCell>
                    <TableCell className="text-right">${item.unitPrice.toFixed(2)}</TableCell>
                    <TableCell className="text-center hidden sm:table-cell">
                      {item.isLabor && <span className="text-xs bg-accent/20 px-2 py-0.5 rounded">Labor</span>}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 justify-end">
                        <Button variant="ghost" size="sm" onClick={() => handleOpenEditDialog(item)}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDeleteItem(item.id)} className="text-destructive hover:text-destructive">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>)}
              </TableBody>
            </Table>
            </div>}
        </div> : <div className="bg-card p-6 rounded-xl shadow-xl">
          <p className="text-muted-foreground">
            No price list exists for this company. Click "Create Default Price List" to get started with pre-populated materials.
          </p>
        </div>}
    </div>;
};