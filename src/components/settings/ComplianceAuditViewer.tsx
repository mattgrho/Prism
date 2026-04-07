import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AlertTriangle, ShieldAlert, RefreshCw, CalendarIcon, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { format, subDays, startOfDay, endOfDay } from 'date-fns';
import { getCarrierById } from '@/lib/insuranceCarriers';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

interface AuditEntry {
  id: string;
  session_id: string;
  user_id: string;
  warning_type: string;
  trigger_content: string | null;
  carrier: string | null;
  mode: string | null;
  created_at: string;
}

type DatePreset = '24h' | '7d' | '30d' | 'all' | 'custom';

export const ComplianceAuditViewer = () => {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [profiles, setProfiles] = useState<Record<string, string>>({});

  // Filters
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [customFrom, setCustomFrom] = useState<Date | undefined>();
  const [customTo, setCustomTo] = useState<Date | undefined>();
  const [warningFilter, setWarningFilter] = useState<string>('all');
  const [userSearch, setUserSearch] = useState('');

  const loadEntries = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('compliance_audit_log')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);

      // Apply date filter at query level for presets
      if (datePreset === '24h') {
        query = query.gte('created_at', subDays(new Date(), 1).toISOString());
      } else if (datePreset === '7d') {
        query = query.gte('created_at', subDays(new Date(), 7).toISOString());
      } else if (datePreset === '30d') {
        query = query.gte('created_at', subDays(new Date(), 30).toISOString());
      } else if (datePreset === 'custom') {
        if (customFrom) query = query.gte('created_at', startOfDay(customFrom).toISOString());
        if (customTo) query = query.lte('created_at', endOfDay(customTo).toISOString());
      }

      if (warningFilter !== 'all') {
        query = query.eq('warning_type', warningFilter);
      }

      const { data, error } = await query;
      if (error) throw error;

      const auditEntries = (data || []) as AuditEntry[];
      setEntries(auditEntries);

      const userIds = [...new Set(auditEntries.map(e => e.user_id))];
      if (userIds.length > 0) {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('id, email, first_name, last_name')
          .in('id', userIds);

        const profileMap: Record<string, string> = {};
        (profileData || []).forEach(p => {
          profileMap[p.id] = p.first_name && p.last_name
            ? `${p.first_name} ${p.last_name}`
            : p.email;
        });
        setProfiles(profileMap);
      }
    } catch (error) {
      console.error('Error loading compliance audit log:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEntries();
  }, [datePreset, customFrom, customTo, warningFilter]);

  // Client-side user search filtering
  const filteredEntries = useMemo(() => {
    if (!userSearch.trim()) return entries;
    const search = userSearch.toLowerCase();
    return entries.filter(e => {
      const name = profiles[e.user_id] || '';
      return name.toLowerCase().includes(search);
    });
  }, [entries, userSearch, profiles]);

  const clearFilters = () => {
    setDatePreset('all');
    setCustomFrom(undefined);
    setCustomTo(undefined);
    setWarningFilter('all');
    setUserSearch('');
  };

  const hasActiveFilters = datePreset !== 'all' || warningFilter !== 'all' || userSearch.trim() !== '';

  return (
    <div className="bg-card p-6 rounded-lg border border-border shadow-lg">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-6 h-6 text-destructive" />
          <h2 className="text-xl font-display font-semibold text-foreground">Compliance Audit Log</h2>
        </div>
        <div className="flex items-center gap-2">
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="text-muted-foreground">
              <X className="w-4 h-4 mr-1" />
              Clear
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={loadEntries} disabled={loading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>
      <p className="text-sm text-muted-foreground mb-4">
        Tracks UPPA and SIU compliance warnings triggered during Prism sessions.
      </p>

      {/* Filters Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        {/* Date Preset */}
        <Select value={datePreset} onValueChange={(v) => setDatePreset(v as DatePreset)}>
          <SelectTrigger>
            <SelectValue placeholder="Date range" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Time</SelectItem>
            <SelectItem value="24h">Last 24 Hours</SelectItem>
            <SelectItem value="7d">Last 7 Days</SelectItem>
            <SelectItem value="30d">Last 30 Days</SelectItem>
            <SelectItem value="custom">Custom Range</SelectItem>
          </SelectContent>
        </Select>

        {/* Warning Type */}
        <Select value={warningFilter} onValueChange={setWarningFilter}>
          <SelectTrigger>
            <SelectValue placeholder="Warning type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Warnings</SelectItem>
            <SelectItem value="UPPA">UPPA Only</SelectItem>
            <SelectItem value="SIU">SIU Only</SelectItem>
          </SelectContent>
        </Select>

        {/* User Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by user..."
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Result count */}
        <div className="flex items-center text-sm text-muted-foreground">
          <Badge variant="secondary" className="font-mono">
            {filteredEntries.length}
          </Badge>
          <span className="ml-2">results</span>
        </div>
      </div>

      {/* Custom date pickers */}
      {datePreset === 'custom' && (
        <div className="flex flex-wrap gap-3 mb-4">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className={cn("justify-start text-left font-normal", !customFrom && "text-muted-foreground")}>
                <CalendarIcon className="w-4 h-4 mr-2" />
                {customFrom ? format(customFrom, 'PPP') : 'From date'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={customFrom}
                onSelect={setCustomFrom}
                disabled={(date) => date > new Date()}
                initialFocus
                className={cn("p-3 pointer-events-auto")}
              />
            </PopoverContent>
          </Popover>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className={cn("justify-start text-left font-normal", !customTo && "text-muted-foreground")}>
                <CalendarIcon className="w-4 h-4 mr-2" />
                {customTo ? format(customTo, 'PPP') : 'To date'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={customTo}
                onSelect={setCustomTo}
                disabled={(date) => date > new Date()}
                initialFocus
                className={cn("p-3 pointer-events-auto")}
              />
            </PopoverContent>
          </Popover>
        </div>
      )}

      {loading ? (
        <div className="text-center py-8 text-muted-foreground">Loading...</div>
      ) : filteredEntries.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          {hasActiveFilters
            ? 'No warnings match your filters.'
            : 'No compliance warnings have been triggered yet.'}
        </div>
      ) : (
        <ScrollArea className="h-[500px]">
          <div className="space-y-3">
            {filteredEntries.map((entry) => {
              const carrier = entry.carrier ? getCarrierById(entry.carrier) : null;
              return (
                <div
                  key={entry.id}
                  className="p-4 rounded-lg border border-border bg-secondary/30"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {entry.warning_type === 'UPPA' ? (
                        <AlertTriangle className="w-4 h-4 text-amber-400" />
                      ) : (
                        <ShieldAlert className="w-4 h-4 text-red-400" />
                      )}
                      <Badge
                        variant="outline"
                        className={
                          entry.warning_type === 'UPPA'
                            ? 'border-amber-500/30 text-amber-400 bg-amber-500/10'
                            : 'border-red-500/30 text-red-400 bg-red-500/10'
                        }
                      >
                        {entry.warning_type}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {entry.mode && <span className="capitalize">{entry.mode} mode</span>}
                        {carrier && <span> • {carrier.name}</span>}
                      </span>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {format(new Date(entry.created_at), 'MMM d, yyyy h:mm a')}
                    </span>
                  </div>
                  <div className="text-sm text-muted-foreground mb-1">
                    <span className="font-medium text-foreground">User:</span>{' '}
                    {profiles[entry.user_id] || entry.user_id.slice(0, 8) + '...'}
                  </div>
                  {entry.trigger_content && (
                    <div className="text-xs text-muted-foreground bg-background/50 p-2 rounded border border-border mt-2 line-clamp-3">
                      <span className="font-medium">Trigger message:</span> {entry.trigger_content}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </ScrollArea>
      )}
    </div>
  );
};
