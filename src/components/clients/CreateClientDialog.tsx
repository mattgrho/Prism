import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Client } from '@/hooks/useClients';

const CARRIERS = [
  'State Farm', 'Allstate', 'USAA', 'Farmers', 'Travelers',
  'Liberty Mutual', 'Safeco', 'Progressive', 'Nationwide', 'TWIA',
];

interface CreateClientDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreateClient: (data: Partial<Client>) => Promise<void>;
}

export const CreateClientDialog = ({ open, onOpenChange, onCreateClient }: CreateClientDialogProps) => {
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    zip: '',
    insurance_carrier: '',
    claim_number: '',
    policy_number: '',
    notes: '',
  });
  const [saving, setSaving] = useState(false);

  const update = (key: string, value: string) => setForm(prev => ({ ...prev, [key]: value }));

  const handleSubmit = async () => {
    if (!form.first_name.trim() && !form.last_name.trim()) return;
    setSaving(true);
    await onCreateClient(form);
    setSaving(false);
    setForm({ first_name: '', last_name: '', email: '', phone: '', address: '', city: '', state: '', zip: '', insurance_carrier: '', claim_number: '', policy_number: '', notes: '' });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New Client</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">First Name *</Label>
              <Input value={form.first_name} onChange={e => update('first_name', e.target.value)} placeholder="John" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Last Name *</Label>
              <Input value={form.last_name} onChange={e => update('last_name', e.target.value)} placeholder="Smith" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Phone</Label>
              <Input type="tel" value={form.phone} onChange={e => update('phone', e.target.value)} placeholder="(555) 123-4567" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Email</Label>
              <Input type="email" value={form.email} onChange={e => update('email', e.target.value)} placeholder="john@email.com" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Address</Label>
            <Input value={form.address} onChange={e => update('address', e.target.value)} placeholder="123 Main St" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">City</Label>
              <Input value={form.city} onChange={e => update('city', e.target.value)} placeholder="Dallas" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">State</Label>
              <Input value={form.state} onChange={e => update('state', e.target.value)} placeholder="TX" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Zip</Label>
              <Input value={form.zip} onChange={e => update('zip', e.target.value)} placeholder="75001" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Insurance Carrier</Label>
              <Select value={form.insurance_carrier} onValueChange={v => update('insurance_carrier', v)}>
                <SelectTrigger><SelectValue placeholder="Select carrier..." /></SelectTrigger>
                <SelectContent>
                  {CARRIERS.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Claim Number</Label>
              <Input value={form.claim_number} onChange={e => update('claim_number', e.target.value)} placeholder="CLM-12345" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Policy Number</Label>
            <Input value={form.policy_number} onChange={e => update('policy_number', e.target.value)} placeholder="POL-67890" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Notes</Label>
            <Textarea value={form.notes} onChange={e => update('notes', e.target.value)} placeholder="Internal notes about this client..." rows={3} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={saving || (!form.first_name.trim() && !form.last_name.trim())}>
            {saving ? 'Creating...' : 'Create Client'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
