import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Plus, Edit2, Save, Trash2, FileText, Layers, RefreshCw } from 'lucide-react';
import { INSURANCE_CARRIERS } from '@/lib/insuranceCarriers';
import { KRONOS_MODE_INFO, KronosMode } from '@/types/kronos';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

interface BasePrompt {
  key: string;
  prompt_text: string;
  updated_at: string;
}

interface PromptModule {
  id: string;
  carrier: string;
  mode: string;
  version: number;
  is_active: boolean;
  prompt_text: string;
  updated_at: string;
}

export const KronosPromptsManager = () => {
  const [basePrompts, setBasePrompts] = useState<BasePrompt[]>([]);
  const [promptModules, setPromptModules] = useState<PromptModule[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // Edit states
  const [editingBasePrompt, setEditingBasePrompt] = useState<BasePrompt | null>(null);
  const [editingModule, setEditingModule] = useState<PromptModule | null>(null);
  
  // New prompt states
  const [showNewBasePrompt, setShowNewBasePrompt] = useState(false);
  const [showNewModule, setShowNewModule] = useState(false);
  const [newBasePrompt, setNewBasePrompt] = useState({ key: '', prompt_text: '' });
  const [newModule, setNewModule] = useState({ carrier: '', mode: 'adjuster', prompt_text: '' });

  // Filter states
  const [carrierFilter, setCarrierFilter] = useState<string>('all');
  const [modeFilter, setModeFilter] = useState<string>('all');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [baseRes, modulesRes] = await Promise.all([
        supabase.from('kronos_base_prompts').select('*').order('key'),
        supabase.from('kronos_prompt_modules').select('*').order('carrier').order('mode').order('version', { ascending: false })
      ]);

      if (baseRes.error) throw baseRes.error;
      if (modulesRes.error) throw modulesRes.error;

      setBasePrompts(baseRes.data || []);
      setPromptModules(modulesRes.data || []);
    } catch (error: any) {
      console.error('Error fetching prompts:', error);
      toast.error('Failed to load prompts');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveBasePrompt = async (prompt: BasePrompt) => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from('kronos_base_prompts')
        .upsert({ 
          key: prompt.key, 
          prompt_text: prompt.prompt_text,
          updated_at: new Date().toISOString()
        });

      if (error) throw error;
      
      toast.success('Base prompt saved');
      setEditingBasePrompt(null);
      fetchData();
    } catch (error: any) {
      console.error('Error saving base prompt:', error);
      toast.error('Failed to save prompt');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateBasePrompt = async () => {
    if (!newBasePrompt.key.trim() || !newBasePrompt.prompt_text.trim()) {
      toast.error('Please fill in all fields');
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from('kronos_base_prompts')
        .insert({
          key: newBasePrompt.key.toUpperCase().replace(/\s+/g, '_'),
          prompt_text: newBasePrompt.prompt_text
        });

      if (error) throw error;

      toast.success('Base prompt created');
      setShowNewBasePrompt(false);
      setNewBasePrompt({ key: '', prompt_text: '' });
      fetchData();
    } catch (error: any) {
      console.error('Error creating base prompt:', error);
      toast.error('Failed to create prompt');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBasePrompt = async (key: string) => {
    if (!confirm(`Are you sure you want to delete the "${key}" prompt?`)) return;

    try {
      const { error } = await supabase
        .from('kronos_base_prompts')
        .delete()
        .eq('key', key);

      if (error) throw error;
      
      toast.success('Base prompt deleted');
      fetchData();
    } catch (error: any) {
      console.error('Error deleting base prompt:', error);
      toast.error('Failed to delete prompt');
    }
  };

  const handleSaveModule = async (module: PromptModule) => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from('kronos_prompt_modules')
        .update({
          prompt_text: module.prompt_text,
          is_active: module.is_active,
          updated_at: new Date().toISOString()
        })
        .eq('id', module.id);

      if (error) throw error;
      
      toast.success('Module saved');
      setEditingModule(null);
      fetchData();
    } catch (error: any) {
      console.error('Error saving module:', error);
      toast.error('Failed to save module');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateModule = async () => {
    if (!newModule.carrier || !newModule.mode || !newModule.prompt_text.trim()) {
      toast.error('Please fill in all fields');
      return;
    }

    setSaving(true);
    try {
      // Get current max version for this carrier+mode
      const { data: existing } = await supabase
        .from('kronos_prompt_modules')
        .select('version')
        .eq('carrier', newModule.carrier)
        .eq('mode', newModule.mode)
        .order('version', { ascending: false })
        .limit(1);

      const newVersion = existing && existing.length > 0 ? existing[0].version + 1 : 1;

      const { error } = await supabase
        .from('kronos_prompt_modules')
        .insert({
          carrier: newModule.carrier,
          mode: newModule.mode,
          prompt_text: newModule.prompt_text,
          version: newVersion,
          is_active: true
        });

      if (error) throw error;

      toast.success('Carrier module created');
      setShowNewModule(false);
      setNewModule({ carrier: '', mode: 'adjuster', prompt_text: '' });
      fetchData();
    } catch (error: any) {
      console.error('Error creating module:', error);
      toast.error('Failed to create module');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteModule = async (id: string) => {
    if (!confirm('Are you sure you want to delete this module?')) return;

    try {
      const { error } = await supabase
        .from('kronos_prompt_modules')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      toast.success('Module deleted');
      fetchData();
    } catch (error: any) {
      console.error('Error deleting module:', error);
      toast.error('Failed to delete module');
    }
  };

  const filteredModules = promptModules.filter(m => {
    if (carrierFilter !== 'all' && m.carrier !== carrierFilter) return false;
    if (modeFilter !== 'all' && m.mode !== modeFilter) return false;
    return true;
  });

  const getCarrierName = (carrierId: string) => {
    if (carrierId === 'GENERIC') return 'Generic (All Carriers)';
    const carrier = INSURANCE_CARRIERS.find(c => c.id === carrierId);
    return carrier?.name || carrierId;
  };

  const getModeName = (mode: string) => {
    return KRONOS_MODE_INFO[mode as KronosMode]?.label || mode;
  };

  if (loading) {
    return <LoadingSpinner size="lg" />;
  }

  return (
    <div className="space-y-6">
      <Tabs defaultValue="base" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="base" className="flex items-center gap-2">
            <FileText className="w-4 h-4" />
            Base Prompts
          </TabsTrigger>
          <TabsTrigger value="modules" className="flex items-center gap-2">
            <Layers className="w-4 h-4" />
            Carrier Modules
          </TabsTrigger>
        </TabsList>

        <TabsContent value="base" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold text-foreground">System Base Prompts</h3>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={fetchData}>
                <RefreshCw className="w-4 h-4 mr-2" />
                Refresh
              </Button>
              <Dialog open={showNewBasePrompt} onOpenChange={setShowNewBasePrompt}>
                <DialogTrigger asChild>
                  <Button variant="gold" size="sm">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Base Prompt
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Create New Base Prompt</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label>Prompt Key</Label>
                      <Input
                        value={newBasePrompt.key}
                        onChange={(e) => setNewBasePrompt(prev => ({ ...prev, key: e.target.value }))}
                        placeholder="e.g., BASE_SYSTEM, MODE_ADJUSTER"
                        className="mt-1"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Use UPPERCASE with underscores. Common keys: BASE_SYSTEM, MODE_ADJUSTER, MODE_CONSULTANT, MODE_COVERAGE
                      </p>
                    </div>
                    <div>
                      <Label>Prompt Text</Label>
                      <Textarea
                        value={newBasePrompt.prompt_text}
                        onChange={(e) => setNewBasePrompt(prev => ({ ...prev, prompt_text: e.target.value }))}
                        placeholder="Enter the prompt text..."
                        rows={12}
                        className="mt-1 font-mono text-sm"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" onClick={() => setShowNewBasePrompt(false)}>Cancel</Button>
                      <Button variant="gold" onClick={handleCreateBasePrompt} disabled={saving}>
                        {saving ? 'Creating...' : 'Create Prompt'}
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          <div className="space-y-3">
            {basePrompts.map(prompt => (
              <Card key={prompt.key} className="bg-card border-border">
                <CardHeader className="py-3 px-4">
                  <div className="flex justify-between items-center">
                    <CardTitle className="text-sm font-mono text-primary">{prompt.key}</CardTitle>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">
                        Updated: {new Date(prompt.updated_at).toLocaleDateString()}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingBasePrompt(prompt)}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteBasePrompt(prompt.key)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="py-2 px-4">
                  <pre className="text-xs text-muted-foreground whitespace-pre-wrap line-clamp-3 font-mono">
                    {prompt.prompt_text}
                  </pre>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Edit Base Prompt Dialog */}
          <Dialog open={!!editingBasePrompt} onOpenChange={(open) => !open && setEditingBasePrompt(null)}>
            <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Edit Base Prompt: {editingBasePrompt?.key}</DialogTitle>
              </DialogHeader>
              {editingBasePrompt && (
                <div className="space-y-4">
                  <div>
                    <Label>Prompt Text</Label>
                    <Textarea
                      value={editingBasePrompt.prompt_text}
                      onChange={(e) => setEditingBasePrompt(prev => prev ? { ...prev, prompt_text: e.target.value } : null)}
                      rows={20}
                      className="mt-1 font-mono text-sm"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setEditingBasePrompt(null)}>Cancel</Button>
                    <Button variant="gold" onClick={() => handleSaveBasePrompt(editingBasePrompt)} disabled={saving}>
                      <Save className="w-4 h-4 mr-2" />
                      {saving ? 'Saving...' : 'Save Changes'}
                    </Button>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>
        </TabsContent>

        <TabsContent value="modules" className="space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <h3 className="text-lg font-semibold text-foreground">Carrier-Specific Modules</h3>
            <div className="flex flex-wrap gap-2">
              <Select value={carrierFilter} onValueChange={setCarrierFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by carrier" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Carriers</SelectItem>
                  <SelectItem value="GENERIC">Generic</SelectItem>
                  {INSURANCE_CARRIERS.map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={modeFilter} onValueChange={setModeFilter}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Filter by mode" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Modes</SelectItem>
                  <SelectItem value="adjuster">Adjuster</SelectItem>
                  <SelectItem value="consultant">Consultant</SelectItem>
                  <SelectItem value="coverage">Coverage</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" size="sm" onClick={fetchData}>
                <RefreshCw className="w-4 h-4" />
              </Button>
              <Dialog open={showNewModule} onOpenChange={setShowNewModule}>
                <DialogTrigger asChild>
                  <Button variant="gold" size="sm">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Module
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Create New Carrier Module</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Carrier</Label>
                        <Select value={newModule.carrier} onValueChange={(v) => setNewModule(prev => ({ ...prev, carrier: v }))}>
                          <SelectTrigger className="mt-1">
                            <SelectValue placeholder="Select carrier" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="GENERIC">Generic (All Carriers)</SelectItem>
                            {INSURANCE_CARRIERS.map(c => (
                              <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>Mode</Label>
                        <Select value={newModule.mode} onValueChange={(v) => setNewModule(prev => ({ ...prev, mode: v }))}>
                          <SelectTrigger className="mt-1">
                            <SelectValue placeholder="Select mode" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="adjuster">Adjuster Mode</SelectItem>
                            <SelectItem value="consultant">Consultant Mode</SelectItem>
                            <SelectItem value="coverage">Coverage Mode</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div>
                      <Label>Prompt Text</Label>
                      <Textarea
                        value={newModule.prompt_text}
                        onChange={(e) => setNewModule(prev => ({ ...prev, prompt_text: e.target.value }))}
                        placeholder="Enter carrier-specific instructions... Use {CARRIER_NAME} token for dynamic replacement."
                        rows={12}
                        className="mt-1 font-mono text-sm"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Use {'{CARRIER_NAME}'} token to dynamically insert the carrier name.
                      </p>
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" onClick={() => setShowNewModule(false)}>Cancel</Button>
                      <Button variant="gold" onClick={handleCreateModule} disabled={saving}>
                        {saving ? 'Creating...' : 'Create Module'}
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          <div className="space-y-3">
            {filteredModules.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                No modules found. Create one to get started.
              </p>
            ) : (
              filteredModules.map(module => (
                <Card key={module.id} className="bg-card border-border">
                  <CardHeader className="py-3 px-4">
                    <div className="flex justify-between items-center flex-wrap gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <CardTitle className="text-sm font-semibold text-foreground">
                          {getCarrierName(module.carrier)}
                        </CardTitle>
                        <Badge variant="outline" className="text-xs">
                          {getModeName(module.mode)}
                        </Badge>
                        <Badge variant="secondary" className="text-xs">
                          v{module.version}
                        </Badge>
                        {!module.is_active && (
                          <Badge variant="destructive" className="text-xs">Inactive</Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">
                          {new Date(module.updated_at).toLocaleDateString()}
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingModule(module)}
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteModule(module.id)}
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="py-2 px-4">
                    <pre className="text-xs text-muted-foreground whitespace-pre-wrap line-clamp-3 font-mono">
                      {module.prompt_text}
                    </pre>
                  </CardContent>
                </Card>
              ))
            )}
          </div>

          {/* Edit Module Dialog */}
          <Dialog open={!!editingModule} onOpenChange={(open) => !open && setEditingModule(null)}>
            <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  Edit Module: {editingModule && getCarrierName(editingModule.carrier)} - {editingModule && getModeName(editingModule.mode)}
                </DialogTitle>
              </DialogHeader>
              {editingModule && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <Badge variant="secondary">Version {editingModule.version}</Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <Label htmlFor="is-active">Active</Label>
                      <Switch
                        id="is-active"
                        checked={editingModule.is_active}
                        onCheckedChange={(checked) => setEditingModule(prev => prev ? { ...prev, is_active: checked } : null)}
                      />
                    </div>
                  </div>
                  <div>
                    <Label>Prompt Text</Label>
                    <Textarea
                      value={editingModule.prompt_text}
                      onChange={(e) => setEditingModule(prev => prev ? { ...prev, prompt_text: e.target.value } : null)}
                      rows={20}
                      className="mt-1 font-mono text-sm"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Use {'{CARRIER_NAME}'} token to dynamically insert the carrier name.
                    </p>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setEditingModule(null)}>Cancel</Button>
                    <Button variant="gold" onClick={() => handleSaveModule(editingModule)} disabled={saving}>
                      <Save className="w-4 h-4 mr-2" />
                      {saving ? 'Saving...' : 'Save Changes'}
                    </Button>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>
        </TabsContent>
      </Tabs>
    </div>
  );
};
