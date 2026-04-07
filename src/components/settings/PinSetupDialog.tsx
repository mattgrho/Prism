import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Lock, KeyRound } from 'lucide-react';
import { toast } from 'sonner';

interface PinSetupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSetPin: (pin: string) => Promise<{ success: boolean; error?: string }>;
}

export const PinSetupDialog = ({ open, onOpenChange, onSetPin }: PinSetupDialogProps) => {
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (pin.length !== 4 || !/^\d{4}$/.test(pin)) {
      toast.error('PIN must be exactly 4 digits');
      return;
    }
    if (pin !== confirmPin) {
      toast.error('PINs do not match');
      return;
    }

    setIsSubmitting(true);
    const result = await onSetPin(pin);
    setIsSubmitting(false);

    if (result.success) {
      toast.success('Admin PIN set successfully');
      setPin('');
      setConfirmPin('');
      onOpenChange(false);
    } else {
      toast.error(result.error || 'Failed to set PIN');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-primary" />
            Set Admin PIN
          </DialogTitle>
          <DialogDescription>
            Create a 4-digit PIN code. This PIN is required to deactivate or remove users. 
            After 5 incorrect attempts, your account will be locked.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-foreground mb-1 block">Enter PIN</label>
            <Input
              type="password"
              maxLength={4}
              placeholder="••••"
              value={pin}
              onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="text-center text-lg tracking-[0.5em]"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-foreground mb-1 block">Confirm PIN</label>
            <Input
              type="password"
              maxLength={4}
              placeholder="••••"
              value={confirmPin}
              onChange={e => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="text-center text-lg tracking-[0.5em]"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={isSubmitting || pin.length !== 4}>
            <Lock className="w-4 h-4 mr-2" />
            {isSubmitting ? 'Setting...' : 'Set PIN'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
