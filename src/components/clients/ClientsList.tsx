import { useState, useEffect } from 'react';
import { User } from '@supabase/supabase-js';
import { useClients, Client } from '@/hooks/useClients';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { Users, Plus, Search, Phone, Mail, MapPin, ChevronRight, DollarSign, FileText, Activity } from 'lucide-react';
import { CreateClientDialog } from './CreateClientDialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface ClientsListProps {
  user: User;
  companyId: string | null;
  onSelectClient: (client: Client) => void;
}

export const ClientsList = ({ user, companyId, onSelectClient }: ClientsListProps) => {
  const { clients, loading, createClient } = useClients(user.id);
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [stats, setStats] = useState({ totalClaimValue: 0, supplementCount: 0 });

  // Fetch aggregate stats from atlantis_supplements linked to user's clients
  useEffect(() => {
    if (!user.id || clients.length === 0) return;
    const clientIds = clients.map(c => c.id);
    supabase
      .from('atlantis_supplements')
      .select('id, total_supplement_value, client_id')
      .in('client_id', clientIds)
      .then(({ data }) => {
        if (data) {
          setStats({
            totalClaimValue: data.reduce((sum, r) => sum + (Number(r.total_supplement_value) || 0), 0),
            supplementCount: data.length,
          });
        }
      });
  }, [user.id, clients]);

  const filtered = clients.filter(c => {
    const q = search.toLowerCase();
    const matchesSearch =
      c.first_name.toLowerCase().includes(q) ||
      c.last_name.toLowerCase().includes(q) ||
      (c.email || '').toLowerCase().includes(q) ||
      (c.phone || '').includes(q) ||
      (c.address || '').toLowerCase().includes(q) ||
      (c.insurance_carrier || '').toLowerCase().includes(q) ||
      (c.claim_number || '').toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const statusCounts = {
    active: clients.filter(c => c.status === 'active').length,
    pending: clients.filter(c => c.status === 'pending').length,
    closed: clients.filter(c => c.status === 'closed').length,
  };

  if (loading) {
    return <LoadingSpinner size="lg" text="Loading clients..." />;
  }

  const statusColor = (s: string) => {
    if (s === 'active') return 'text-emerald-400';
    if (s === 'pending') return 'text-amber-400';
    return 'text-muted-foreground';
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="flex items-center justify-center gap-3">
          <Users className="w-8 h-8 text-primary" />
          <h1 className="text-3xl font-display font-bold bg-gradient-to-r from-primary via-blue-500 to-cyan-500 bg-clip-text text-transparent">
            Clients
          </h1>
        </div>
        <p className="text-muted-foreground text-sm max-w-md mx-auto">
          Manage client profiles with linked estimates, supplements, photos, and Prism history.
        </p>
      </div>

      {/* Dashboard Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="border-border/60">
          <CardContent className="py-4 px-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
              <Users className="w-4 h-4 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{clients.length}</p>
              <p className="text-xs text-muted-foreground">Total Clients</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/60">
          <CardContent className="py-4 px-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/10 flex items-center justify-center">
              <DollarSign className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">${stats.totalClaimValue.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground">Total Claim Value</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/60">
          <CardContent className="py-4 px-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-500/10 flex items-center justify-center">
              <FileText className="w-4 h-4 text-blue-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{stats.supplementCount}</p>
              <p className="text-xs text-muted-foreground">Supplements</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/60">
          <CardContent className="py-4 px-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-500/10 flex items-center justify-center">
              <Activity className="w-4 h-4 text-amber-400" />
            </div>
            <div className="flex gap-2 text-xs">
              <span className="text-emerald-400 font-semibold">{statusCounts.active} active</span>
              <span className="text-amber-400 font-semibold">{statusCounts.pending} pending</span>
              <span className="text-muted-foreground font-semibold">{statusCounts.closed} closed</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search + Filter + Add */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search clients by name, email, carrier, claim..."
            className="pl-10"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[130px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="closed">Closed</SelectItem>
          </SelectContent>
        </Select>
        <Button onClick={() => setShowCreate(true)}>
          <Plus className="w-4 h-4 mr-2" />
          New Client
        </Button>
      </div>

      {/* Client List */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Users className="w-12 h-12 mx-auto mb-3 text-muted-foreground/40" />
            <p className="text-muted-foreground">
              {clients.length === 0 ? 'No clients yet — create your first client profile' : 'No clients match your search'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((client) => (
            <Card 
              key={client.id} 
              className="cursor-pointer hover:border-primary/40 hover:shadow-sm transition-all"
              onClick={() => onSelectClient(client)}
            >
              <CardContent className="py-4 flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <span className="text-sm font-bold text-primary">
                    {(client.first_name?.[0] || '').toUpperCase()}{(client.last_name?.[0] || '').toUpperCase()}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-foreground truncate">
                      {client.first_name} {client.last_name}
                    </h3>
                    <Badge variant="outline" className={`text-xs shrink-0 capitalize ${statusColor(client.status)}`}>
                      {client.status}
                    </Badge>
                    {client.insurance_carrier && (
                      <Badge variant="secondary" className="text-xs shrink-0">{client.insurance_carrier}</Badge>
                    )}
                    {client.claim_number && (
                      <Badge variant="outline" className="text-xs shrink-0 font-mono">#{client.claim_number}</Badge>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    {client.phone && (
                      <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{client.phone}</span>
                    )}
                    {client.email && (
                      <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{client.email}</span>
                    )}
                    {client.address && (
                      <span className="flex items-center gap-1 truncate max-w-[200px]"><MapPin className="w-3 h-3" />{client.address}{client.city ? `, ${client.city}` : ''}</span>
                    )}
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <CreateClientDialog
        open={showCreate}
        onOpenChange={setShowCreate}
        onCreateClient={async (data) => {
          const result = await createClient({ ...data, company_id: companyId });
          if (result) {
            setShowCreate(false);
          }
        }}
      />
    </div>
  );
};
