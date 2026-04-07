import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { UserPlus } from 'lucide-react';
import { toast } from 'sonner';

const CARRIERS = [
  'State Farm', 'Allstate', 'USAA', 'Farmers', 'Travelers',
  'Liberty Mutual', 'Safeco', 'Progressive', 'Nationwide', 'TWIA',
];

interface CrmClientPromptProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  companyId: string | null;
  prefillData?: {
    customerName?: string;
    customerAddress?: string;
    customerPhone?: string;
    customerEmail?: string;
    insuranceCarrier?: string;
    claimNumber?: string;
  };
  onClientCreated: (clientId: string) => void;
  onSkip: () => void;
  moduleName: string;
}

export const CrmClientPrompt = ({
  open, onOpenChange, userId, companyId, prefillData, onClientCreated, onSkip, moduleName,
}: CrmClientPromptProps) => {
  const [isCreating, setIsCreating] = useState(false);
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    phone: prefillData?.customerPhone || '',
    email: prefillData?.customerEmail || '',
    address: prefillData?.customerAddress || '',
    insurance_carrier: prefillData?.insuranceCarrier || '',
    claim_number: prefillData?.claimNumber || '',
  });

  // Try to parse name from prefill
  useState(() => {
    if (prefillData?.customerName) {
      const parts = prefillData.customerName.trim().split(/\s+/);
      if (parts.length >= 2) {
        setForm(prev => ({ ...prev, first_name: parts[0], last_name: parts.slice(1).join(' ') }));
      } else if (parts.length === 1) {
        setForm(prev => ({ ...prev, first_name: parts[0] }));
      }
    }
  });

  const handleCreate = async () => {
    if (!form.first_name.trim()) {
      toast.error('First name is required');
      return;
    }
    setIsCreating(true);
    try {
      const { data, error } = await supabase
        .from('clients')
        .insert({
          user_id: userId,
          company_id: companyId,
          first_name: form.first_name.trim(),
          last_name: form.last_name.trim(),
          phone: form.phone || null,
          email: form.email || null,
          address: form.address || null,
          insurance_carrier: form.insurance_carrier || null,
          claim_number: form.claim_number || null,
          status: 'active',
        } as never)
        .select()
        .single();

      if (error) throw error;
      toast.success(`Client "${form.first_name} ${form.last_name}" created and linked`);
      onClientCreated(data.id);
      onOpenChange(false);
    } catch (err) {
      console.error('Failed to create client:', err);
      toast.error('Failed to create client');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-md">
        <AlertDialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <UserPlus className="w-5 h-5 text-primary" />
            </div>
            <AlertDialogTitle className="text-lg">Create Client Profile?</AlertDialogTitle>
          </div>
          <AlertDialogDescription>
            Would you like to create a CRM profile for this client? All {moduleName} outputs (PDFs, notes, sessions) will be linked automatically.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-3 py-2">
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-xs">First Name *</Label>
              <Input value={form.first_name} onChange={e => setForm(p => ({ ...p, first_name: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Last Name</Label>
              <Input value={form.last_name} onChange={e => setForm(p => ({ ...p, last_name: e.target.value }))} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-xs">Phone</Label>
              <Input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Email</Label>
              <Input value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Address</Label>
            <Input value={form.address} onChange={e => setForm(p => ({ ...p, address: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-xs">Insurance Carrier</Label>
              <Select value={form.insurance_carrier} onValueChange={v => setForm(p => ({ ...p, insurance_carrier: v }))}>
                <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                <SelectContent>
                  {CARRIERS.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Claim Number</Label>
              <Input value={form.claim_number} onChange={e => setForm(p => ({ ...p, claim_number: e.target.value }))} />
            </div>
          </div>
        </div>

        <AlertDialogFooter className="gap-2 sm:gap-0">
          <AlertDialogCancel onClick={onSkip} disabled={isCreating}>
            Skip
          </AlertDialogCancel>
          <AlertDialogAction onClick={handleCreate} disabled={isCreating || !form.first_name.trim()}>
            {isCreating ? 'Creating...' : 'Create & Link'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
