import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Users } from 'lucide-react';

interface ClientOption {
  id: string;
  first_name: string;
  last_name: string;
  address: string | null;
  insurance_carrier: string | null;
}

interface ClientSelectorProps {
  userId: string;
  value: string;
  onValueChange: (clientId: string) => void;
  disabled?: boolean;
  label?: string;
}

export const ClientSelector = ({ userId, value, onValueChange, disabled, label }: ClientSelectorProps) => {
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchClients = async () => {
      const { data } = await supabase
        .from('clients')
        .select('id, first_name, last_name, address, insurance_carrier')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false });
      setClients(data || []);
      setLoading(false);
    };
    fetchClients();
  }, [userId]);

  if (loading || clients.length === 0) return null;

  return (
    <div className="space-y-2">
      {label && (
        <label className="text-sm font-medium text-foreground flex items-center gap-2">
          <Users className="w-4 h-4 text-muted-foreground" />
          {label} <span className="text-xs text-muted-foreground font-normal">(Optional)</span>
        </label>
      )}
      <Select value={value} onValueChange={onValueChange} disabled={disabled}>
        <SelectTrigger className="w-full">
          <SelectValue placeholder="Link to a client profile..." />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="none">No client linked</SelectItem>
          {clients.map(c => (
            <SelectItem key={c.id} value={c.id}>
              {c.first_name} {c.last_name}
              {c.insurance_carrier ? ` — ${c.insurance_carrier}` : ''}
              {c.address ? ` • ${c.address}` : ''}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};
