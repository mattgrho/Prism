import { useState, useEffect, useCallback } from 'react';
import { User } from '@supabase/supabase-js';
import { useClients, Client, ClientDocument } from '@/hooks/useClients';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { toast } from 'sonner';
import {
  ArrowLeft, Save, Trash2, Upload, FileText, Image, File,
  Waves, MessageSquare, Clipboard, Home, Phone, Mail, Shield,
  Calendar, DollarSign, X
} from 'lucide-react';
import { ClientCommunications } from './ClientCommunications';

const CARRIERS = [
  'State Farm', 'Allstate', 'USAA', 'Farmers', 'Travelers',
  'Liberty Mutual', 'Safeco', 'Progressive', 'Nationwide', 'TWIA',
];

interface LinkedRecords {
  jobs: Array<{ id: string; title: string; created_at: string }>;
  supplements: Array<{ id: string; title: string; created_at: string }>;
  atlantis: Array<{ id: string; carrier: string; total_supplement_value: number; created_at: string; status: string }>;
  prism: Array<{ id: string; carrier: string; mode: string; created_at: string }>;
  retail: Array<{ id: string; title: string; created_at: string }>;
}

interface ClientProfileProps {
  user: User;
  client: Client;
  companyId: string | null;
  onBack: () => void;
}

export const ClientProfile = ({ user, client, companyId, onBack }: ClientProfileProps) => {
  const { updateClient, deleteClient, fetchDocuments, uploadDocument, deleteDocument, fetchLinkedRecords } = useClients(user.id);
  const [form, setForm] = useState({ ...client });
  const [saving, setSaving] = useState(false);
  const [documents, setDocuments] = useState<ClientDocument[]>([]);
  const [linkedRecords, setLinkedRecords] = useState<LinkedRecords | null>(null);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [loadingRecords, setLoadingRecords] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const update = (key: string, value: string | null) => setForm(prev => ({ ...prev, [key]: value }));

  const loadData = useCallback(async () => {
    setLoadingDocs(true);
    setLoadingRecords(true);
    const [docs, records] = await Promise.all([
      fetchDocuments(client.id),
      fetchLinkedRecords(client.id),
    ]);
    setDocuments(docs);
    setLinkedRecords(records as LinkedRecords);
    setLoadingDocs(false);
    setLoadingRecords(false);
  }, [client.id, fetchDocuments, fetchLinkedRecords]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleSave = async () => {
    setSaving(true);
    const { id, user_id, created_at, updated_at, ...updates } = form;
    await updateClient(client.id, updates);
    setSaving(false);
  };

  const handleDelete = async () => {
    if (!confirm(`Delete client ${client.first_name} ${client.last_name}? This will unlink all associated records.`)) return;
    const ok = await deleteClient(client.id);
    if (ok) onBack();
  };

  const handleFileUpload = async (files: FileList | File[]) => {
    setUploading(true);
    for (const file of Array.from(files)) {
      const validTypes = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];
      if (!validTypes.includes(file.type)) {
        toast.error(`${file.name}: Only PNG, JPG, and PDF files are supported`);
        continue;
      }
      const doc = await uploadDocument(client.id, file);
      if (doc) {
        setDocuments(prev => [doc, ...prev]);
      }
    }
    setUploading(false);
  };

  const handleDeleteDoc = async (doc: ClientDocument) => {
    const ok = await deleteDocument(doc);
    if (ok) setDocuments(prev => prev.filter(d => d.id !== doc.id));
  };

  const getDocUrl = (filePath: string) => {
    const { data } = supabase.storage.from('client-documents').getPublicUrl(filePath);
    return data?.publicUrl || '';
  };

  const getSignedUrl = async (filePath: string) => {
    const { data } = await supabase.storage.from('client-documents').createSignedUrl(filePath, 3600);
    return data?.signedUrl || '';
  };

  const totalRecords = linkedRecords
    ? linkedRecords.jobs.length + linkedRecords.supplements.length + linkedRecords.atlantis.length + linkedRecords.prism.length + linkedRecords.retail.length
    : 0;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-8">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-display font-bold text-foreground">
            {form.first_name} {form.last_name}
          </h1>
          <p className="text-sm text-muted-foreground">
            Client since {new Date(client.created_at).toLocaleDateString()} • {totalRecords} linked records • {documents.length} documents
          </p>
        </div>
        <Button variant="destructive" size="sm" onClick={handleDelete}>
          <Trash2 className="w-4 h-4" />
        </Button>
      </div>

      <Tabs defaultValue="details" className="w-full">
        <TabsList className="grid w-full grid-cols-4 mb-4">
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="documents">
            Documents ({documents.length})
          </TabsTrigger>
          <TabsTrigger value="communications">
            Comms
          </TabsTrigger>
          <TabsTrigger value="timeline">
            Timeline ({totalRecords})
          </TabsTrigger>
        </TabsList>

        {/* Details Tab */}
        <TabsContent value="details">
          <Card>
            <CardContent className="pt-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">First Name</Label>
                  <Input value={form.first_name} onChange={e => update('first_name', e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Last Name</Label>
                  <Input value={form.last_name} onChange={e => update('last_name', e.target.value)} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Phone</Label>
                  <Input type="tel" value={form.phone || ''} onChange={e => update('phone', e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Email</Label>
                  <Input type="email" value={form.email || ''} onChange={e => update('email', e.target.value)} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Address</Label>
                <Input value={form.address || ''} onChange={e => update('address', e.target.value)} />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">City</Label>
                  <Input value={form.city || ''} onChange={e => update('city', e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">State</Label>
                  <Input value={form.state || ''} onChange={e => update('state', e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Zip</Label>
                  <Input value={form.zip || ''} onChange={e => update('zip', e.target.value)} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Insurance Carrier</Label>
                  <Select value={form.insurance_carrier || ''} onValueChange={v => update('insurance_carrier', v)}>
                    <SelectTrigger><SelectValue placeholder="Select carrier..." /></SelectTrigger>
                    <SelectContent>
                      {CARRIERS.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Claim Number</Label>
                  <Input value={form.claim_number || ''} onChange={e => update('claim_number', e.target.value)} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Policy Number</Label>
                  <Input value={form.policy_number || ''} onChange={e => update('policy_number', e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Status</Label>
                  <Select value={form.status || 'active'} onValueChange={v => update('status', v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="closed">Closed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Notes</Label>
                <Textarea value={form.notes || ''} onChange={e => update('notes', e.target.value)} rows={3} />
              </div>
              <Button onClick={handleSave} disabled={saving} className="w-full">
                <Save className="w-4 h-4 mr-2" />
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Documents Tab */}
        <TabsContent value="documents">
          <div className="space-y-4">
            {/* Upload Zone */}
            <div
              className={`relative rounded-lg border-2 border-dashed p-8 text-center transition-colors ${
                dragOver ? 'bg-primary/10 border-primary' : 'border-muted-foreground/25 bg-muted/30 hover:bg-muted/50'
              }`}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                handleFileUpload(e.dataTransfer.files);
              }}
            >
              {uploading ? (
                <LoadingSpinner size="md" text="Uploading..." />
              ) : (
                <>
                  <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground mb-1">Drag & drop photos or PDFs</p>
                  <p className="text-xs text-muted-foreground">PNG, JPG, PDF • Damage photos, scope sheets, invoices, carrier correspondence</p>
                  <input
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp,.pdf"
                    multiple
                    onChange={(e) => { if (e.target.files?.length) handleFileUpload(e.target.files); }}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                </>
              )}
            </div>

            {/* Document Grid */}
            {loadingDocs ? (
              <LoadingSpinner size="md" text="Loading documents..." />
            ) : documents.length === 0 ? (
              <Card><CardContent className="py-8 text-center text-muted-foreground text-sm">No documents uploaded yet</CardContent></Card>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {documents.map(doc => (
                  <Card key={doc.id} className="group relative overflow-hidden">
                    <CardContent className="p-3">
                      <div className="flex items-center gap-2 mb-2">
                        {doc.file_type === 'photo' ? (
                          <Image className="w-4 h-4 text-blue-500 shrink-0" />
                        ) : doc.file_type === 'pdf' ? (
                          <FileText className="w-4 h-4 text-red-500 shrink-0" />
                        ) : (
                          <File className="w-4 h-4 text-muted-foreground shrink-0" />
                        )}
                        <span className="text-xs font-medium truncate">{doc.file_name}</span>
                      </div>
                      <p className="text-[10px] text-muted-foreground mb-2">
                        {new Date(doc.created_at).toLocaleDateString()}
                      </p>
                      <div className="flex gap-1">
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-xs h-7 flex-1"
                          onClick={async () => {
                            const url = await getSignedUrl(doc.file_path);
                            if (url) window.open(url, '_blank');
                          }}
                        >
                          View
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-xs h-7 text-destructive hover:text-destructive"
                          onClick={() => handleDeleteDoc(doc)}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        {/* Communications Tab */}
        <TabsContent value="communications">
          <ClientCommunications clientId={client.id} userId={user.id} clientName={`${client.first_name} ${client.last_name}`} />
        </TabsContent>

        {/* Timeline Tab */}
        <TabsContent value="timeline">
          {loadingRecords ? (
            <LoadingSpinner size="md" text="Loading timeline..." />
          ) : totalRecords === 0 ? (
            <Card><CardContent className="py-8 text-center text-muted-foreground text-sm">
              No linked records yet. Assign this client to jobs and supplements to see them here.
            </CardContent></Card>
          ) : (
            <div className="relative pl-6 space-y-0">
              {/* Vertical line */}
              <div className="absolute left-[11px] top-2 bottom-2 w-px bg-border" />

              {(() => {
                type TimelineItem = {
                  id: string;
                  date: string;
                  module: 'extracta' | 'axiom' | 'prometheus' | 'kratos' | 'retail';
                  title: string;
                  subtitle?: string;
                  value?: number;
                  status?: string;
                };

                const items: TimelineItem[] = [];

                if (linkedRecords) {
                  linkedRecords.jobs.forEach(j => items.push({
                    id: j.id, date: j.created_at, module: 'extracta',
                    title: j.title, subtitle: 'Estimate parsed',
                  }));
                  linkedRecords.supplements.forEach(s => items.push({
                    id: s.id, date: s.created_at, module: 'axiom',
                    title: s.title, subtitle: 'Supplement estimate',
                  }));
                  linkedRecords.atlantis.forEach(a => items.push({
                    id: a.id, date: a.created_at, module: 'prometheus',
                    title: `${a.carrier || 'Unknown'} Supplement`,
                    value: a.total_supplement_value,
                    status: a.status,
                  }));
                  linkedRecords.prism.forEach(p => items.push({
                    id: p.id, date: p.created_at, module: 'kratos',
                    title: `${p.carrier} — ${p.mode}`,
                    subtitle: 'AI session',
                  }));
                  linkedRecords.retail.forEach(r => items.push({
                    id: r.id, date: r.created_at, module: 'retail',
                    title: r.title, subtitle: 'Retail proposal',
                  }));
                }

                items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

                const moduleConfig: Record<string, { icon: typeof Clipboard; color: string; label: string }> = {
                  extracta: { icon: Clipboard, color: 'text-primary', label: 'Extracta' },
                  axiom: { icon: FileText, color: 'text-amber-500', label: 'Axiom' },
                  prometheus: { icon: Waves, color: 'text-cyan-500', label: 'Prometheus' },
                  kratos: { icon: MessageSquare, color: 'text-violet-500', label: 'Kratos GPT' },
                  retail: { icon: Home, color: 'text-green-500', label: 'Retail' },
                };

                let lastDateLabel = '';

                return items.map((item) => {
                  const config = moduleConfig[item.module];
                  const Icon = config.icon;
                  const dateObj = new Date(item.date);
                  const dateLabel = dateObj.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
                  const timeLabel = dateObj.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
                  const showDateHeader = dateLabel !== lastDateLabel;
                  lastDateLabel = dateLabel;

                  return (
                    <div key={item.id}>
                      {showDateHeader && (
                        <div className="relative flex items-center gap-2 py-3 -ml-6 pl-8">
                          <Calendar className="w-3 h-3 text-muted-foreground" />
                          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{dateLabel}</span>
                        </div>
                      )}
                      <div className="relative flex items-start gap-3 py-2.5 group">
                        {/* Dot */}
                        <div className={`absolute -left-6 top-3.5 w-[9px] h-[9px] rounded-full border-2 border-background ring-2 ${
                          item.module === 'extracta' ? 'ring-primary bg-primary' :
                          item.module === 'axiom' ? 'ring-amber-500 bg-amber-500' :
                          item.module === 'prometheus' ? 'ring-cyan-500 bg-cyan-500' :
                          item.module === 'kratos' ? 'ring-violet-500 bg-violet-500' :
                          'ring-green-500 bg-green-500'
                        }`} />

                        <div className="flex-1 rounded-lg border bg-card p-3 transition-colors group-hover:bg-muted/50">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <div className="flex items-center gap-2 min-w-0">
                              <Icon className={`w-4 h-4 shrink-0 ${config.color}`} />
                              <Badge variant="outline" className="text-[10px] shrink-0">{config.label}</Badge>
                              <span className="text-sm font-medium truncate">{item.title}</span>
                            </div>
                            <span className="text-[10px] text-muted-foreground whitespace-nowrap">{timeLabel}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            {item.subtitle && (
                              <span className="text-xs text-muted-foreground">{item.subtitle}</span>
                            )}
                            {item.value !== undefined && item.value > 0 && (
                              <span className="text-xs font-mono font-semibold text-primary">
                                <DollarSign className="w-3 h-3 inline -mt-0.5" />
                                {item.value.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                              </span>
                            )}
                            {item.status && (
                              <Badge variant={item.status === 'complete' ? 'default' : 'outline'} className="text-[10px]">{item.status}</Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};
