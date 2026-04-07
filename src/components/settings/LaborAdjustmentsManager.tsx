import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, TrendingUp, Building2, Layers, Wrench } from 'lucide-react';
import { LaborAdjustment, DEFAULT_LABOR_ADJUSTMENTS } from '@/types/retail';

interface LaborAdjustmentRecord {
  id: string;
  company_id: string;
  adjustment_type: string;
  threshold: string;
  adder_per_unit: number;
  unit: string;
}

interface LaborAdjustmentsManagerProps {
  companyId: string | null;
}

const ADJUSTMENT_TYPES = [
  { value: 'pitch', label: 'Roof Pitch', icon: TrendingUp },
  { value: 'stories', label: 'Building Stories', icon: Building2 },
  { value: 'base_install', label: 'Base Install Price', icon: Layers },
  { value: 'misc_labor', label: 'Misc Labor Add-On', icon: Wrench },
];

const PITCH_THRESHOLDS = ['7/12', '8/12', '9/12', '10/12', '11/12', '12/12'];
const STORY_THRESHOLDS = ['2', '3', '4+'];
const BASE_INSTALL_THRESHOLDS = ['Shingle', 'Metal', 'Tile'];
const MISC_LABOR_THRESHOLDS = ['Re-deck', 'New Vent Install', 'Ridge Vent Install', 'Layer of Felt'];

export function LaborAdjustmentsManager({ companyId }: LaborAdjustmentsManagerProps) {
  const [adjustments, setAdjustments] = useState<LaborAdjustmentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAdjustment, setEditingAdjustment] = useState<LaborAdjustmentRecord | null>(null);
  
  const [formData, setFormData] = useState({
    adjustment_type: 'pitch',
    threshold: '',
    adder_per_unit: 0,
    unit: 'sq',
  });

  useEffect(() => {
    if (companyId) {
      fetchAdjustments();
    }
  }, [companyId]);

  const fetchAdjustments = async () => {
    if (!companyId) return;
    
    setLoading(true);
    const { data, error } = await supabase
      .from('labor_adjustments')
      .select('*')
      .eq('company_id', companyId)
      .order('adjustment_type', { ascending: true })
      .order('threshold', { ascending: true });

    if (error) {
      toast.error('Failed to load labor adjustments');
      console.error(error);
    } else {
      setAdjustments(data || []);
    }
    setLoading(false);
  };

  const createDefaultAdjustments = async () => {
    if (!companyId) return;

    const adjustmentsToInsert = DEFAULT_LABOR_ADJUSTMENTS.map(adj => ({
      adjustment_type: adj.adjustmentType,
      threshold: adj.threshold,
      adder_per_unit: adj.adderPerUnit,
      unit: adj.unit,
      company_id: companyId,
    }));

    const { error } = await supabase
      .from('labor_adjustments')
      .insert(adjustmentsToInsert);

    if (error) {
      toast.error('Failed to create default adjustments');
      console.error(error);
    } else {
      toast.success('Default labor adjustments created');
      fetchAdjustments();
    }
  };

  const handleSubmit = async () => {
    if (!companyId || !formData.threshold) {
      toast.error('Please fill in all fields');
      return;
    }

    if (editingAdjustment) {
      const { error } = await supabase
        .from('labor_adjustments')
        .update({
          adjustment_type: formData.adjustment_type,
          threshold: formData.threshold,
          adder_per_unit: formData.adder_per_unit,
          unit: formData.unit,
        })
        .eq('id', editingAdjustment.id);

      if (error) {
        toast.error('Failed to update adjustment');
        console.error(error);
      } else {
        toast.success('Adjustment updated');
        fetchAdjustments();
        resetForm();
      }
    } else {
      const { error } = await supabase
        .from('labor_adjustments')
        .insert({
          company_id: companyId,
          adjustment_type: formData.adjustment_type,
          threshold: formData.threshold,
          adder_per_unit: formData.adder_per_unit,
          unit: formData.unit,
        });

      if (error) {
        toast.error('Failed to add adjustment');
        console.error(error);
      } else {
        toast.success('Adjustment added');
        fetchAdjustments();
        resetForm();
      }
    }
  };

  const handleEdit = (adjustment: LaborAdjustmentRecord) => {
    setEditingAdjustment(adjustment);
    setFormData({
      adjustment_type: adjustment.adjustment_type,
      threshold: adjustment.threshold,
      adder_per_unit: adjustment.adder_per_unit,
      unit: adjustment.unit,
    });
    setDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase
      .from('labor_adjustments')
      .delete()
      .eq('id', id);

    if (error) {
      toast.error('Failed to delete adjustment');
      console.error(error);
    } else {
      toast.success('Adjustment deleted');
      fetchAdjustments();
    }
  };

  const resetForm = () => {
    setFormData({
      adjustment_type: 'pitch',
      threshold: '',
      adder_per_unit: 0,
      unit: 'sq',
    });
    setEditingAdjustment(null);
    setDialogOpen(false);
  };

  const getThresholdOptions = () => {
    switch (formData.adjustment_type) {
      case 'pitch': return PITCH_THRESHOLDS;
      case 'stories': return STORY_THRESHOLDS;
      case 'base_install': return BASE_INSTALL_THRESHOLDS;
      case 'misc_labor': return MISC_LABOR_THRESHOLDS;
      default: return PITCH_THRESHOLDS;
    }
  };

  const formatThreshold = (type: string, threshold: string) => {
    if (type === 'pitch') {
      return `${threshold} pitch`;
    }
    if (type === 'stories') {
      return `${threshold} ${threshold === '1' ? 'story' : 'stories'}`;
    }
    return threshold;
  };

  const getUnitLabel = () => {
    switch (formData.adjustment_type) {
      case 'base_install': return 'Base Price per Square ($)';
      case 'misc_labor': return 'Price per Unit ($)';
      default: return 'Adder per Square ($)';
    }
  };

  const pitchAdjustments = adjustments.filter(a => a.adjustment_type === 'pitch');
  const storyAdjustments = adjustments.filter(a => a.adjustment_type === 'stories');
  const baseInstallAdjustments = adjustments.filter(a => a.adjustment_type === 'base_install');
  const miscLaborAdjustments = adjustments.filter(a => a.adjustment_type === 'misc_labor');

  if (!companyId) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        No company associated with your account.
      </div>
    );
  }

  if (loading) {
    return <div className="text-center py-8">Loading labor adjustments...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Labor Adjustments</h3>
          <p className="text-sm text-muted-foreground">
            Configure labor cost adders based on roof pitch and building stories
          </p>
        </div>
        <div className="flex gap-2">
          {adjustments.length === 0 && (
            <Button variant="outline" onClick={createDefaultAdjustments}>
              Load Defaults
            </Button>
          )}
          <Dialog open={dialogOpen} onOpenChange={(open) => {
            if (!open) resetForm();
            setDialogOpen(open);
          }}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Adjustment
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingAdjustment ? 'Edit' : 'Add'} Labor Adjustment
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>Adjustment Type</Label>
                  <Select
                    value={formData.adjustment_type}
                    onValueChange={(value) => setFormData(prev => ({ 
                      ...prev, 
                      adjustment_type: value,
                      threshold: '' 
                    }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ADJUSTMENT_TYPES.map(type => (
                        <SelectItem key={type.value} value={type.value}>
                          <div className="flex items-center gap-2">
                            <type.icon className="h-4 w-4" />
                            {type.label}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Threshold</Label>
                  <Select
                    value={formData.threshold}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, threshold: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select threshold" />
                    </SelectTrigger>
                    <SelectContent>
                      {getThresholdOptions().map(threshold => (
                        <SelectItem key={threshold} value={threshold}>
                          {formatThreshold(formData.adjustment_type, threshold)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>{getUnitLabel()}</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={formData.adder_per_unit}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      adder_per_unit: parseFloat(e.target.value) || 0 
                    }))}
                  />
                  <p className="text-xs text-muted-foreground">
                    {formData.adjustment_type === 'base_install' 
                      ? 'Base labor cost per roofing square for this material type'
                      : formData.adjustment_type === 'misc_labor'
                      ? 'Additional labor cost for this add-on service'
                      : 'Additional cost added per roofing square for this condition'}
                  </p>
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <Button variant="outline" onClick={resetForm}>
                    Cancel
                  </Button>
                  <Button onClick={handleSubmit}>
                    {editingAdjustment ? 'Update' : 'Add'} Adjustment
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Base Install Prices Section */}
      <Card className="border-primary/30">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Layers className="h-5 w-5 text-primary" />
            Base Install Prices (per Square)
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Set the base labor cost per roofing square for each material type
          </p>
        </CardHeader>
        <CardContent>
          {baseInstallAdjustments.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              No base install prices configured. Add Shingle ($80), Metal ($150), or Tile ($225).
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Material Type</TableHead>
                  <TableHead className="text-right">Base Price/sq</TableHead>
                  <TableHead className="w-20"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {baseInstallAdjustments.map(adj => (
                  <TableRow key={adj.id}>
                    <TableCell className="font-medium">{adj.threshold}</TableCell>
                    <TableCell className="text-right">
                      ${adj.adder_per_unit.toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => handleEdit(adj)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive"
                          onClick={() => handleDelete(adj.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Miscellaneous Labor Add-Ons Section */}
      <Card className="border-primary/30">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Wrench className="h-5 w-5 text-primary" />
            Miscellaneous Labor Add-Ons
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Additional labor services like re-deck, vent installs, ridge vent, and felt layers
          </p>
        </CardHeader>
        <CardContent>
          {miscLaborAdjustments.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              No miscellaneous labor add-ons configured
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Add-On Service</TableHead>
                  <TableHead className="text-right">Price/unit</TableHead>
                  <TableHead className="w-20"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {miscLaborAdjustments.map(adj => (
                  <TableRow key={adj.id}>
                    <TableCell className="font-medium">{adj.threshold}</TableCell>
                    <TableCell className="text-right">
                      ${adj.adder_per_unit.toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => handleEdit(adj)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive"
                          onClick={() => handleDelete(adj.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-5 w-5 text-primary" />
              Pitch Adjustments
            </CardTitle>
          </CardHeader>
          <CardContent>
            {pitchAdjustments.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                No pitch adjustments configured
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Pitch</TableHead>
                    <TableHead className="text-right">Adder/sq</TableHead>
                    <TableHead className="w-20"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pitchAdjustments.map(adj => (
                    <TableRow key={adj.id}>
                      <TableCell className="font-medium">{adj.threshold}</TableCell>
                      <TableCell className="text-right">
                        ${adj.adder_per_unit.toFixed(2)}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleEdit(adj)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive"
                            onClick={() => handleDelete(adj.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Building2 className="h-5 w-5 text-primary" />
              Story Adjustments
            </CardTitle>
          </CardHeader>
          <CardContent>
            {storyAdjustments.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                No story adjustments configured
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Stories</TableHead>
                    <TableHead className="text-right">Adder/sq</TableHead>
                    <TableHead className="w-20"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {storyAdjustments.map(adj => (
                    <TableRow key={adj.id}>
                      <TableCell className="font-medium">
                        {adj.threshold} {adj.threshold === '1' ? 'story' : 'stories'}
                      </TableCell>
                      <TableCell className="text-right">
                        ${adj.adder_per_unit.toFixed(2)}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleEdit(adj)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive"
                            onClick={() => handleDelete(adj.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="bg-muted/50">
        <CardContent className="pt-4">
          <p className="text-sm text-muted-foreground">
            <strong>How it works:</strong> Base install prices set the foundation cost per square for each roofing material. 
            Pitch and story adjustments add extra cost per square based on job conditions. Miscellaneous labor add-ons 
            are priced per unit for additional services like re-decking or vent installation.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
