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
import { Lock, AlertTriangle } from 'lucide-react';

interface PinVerifyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onVerify: (pin: string) => Promise<{ success: boolean; error?: string; locked?: boolean; attemptsRemaining?: number }>;
  actionLabel: string;
  targetUserEmail: string;
}

export const PinVerifyDialog = ({ open, onOpenChange, onVerify, actionLabel, targetUserEmail }: PinVerifyDialogProps) => {
  const [pin, setPin] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attemptsRemaining, setAttemptsRemaining] = useState<number | null>(null);

  const handleVerify = async () => {
    if (pin.length !== 4) return;

    setIsVerifying(true);
    setError(null);
    const result = await onVerify(pin);
    setIsVerifying(false);

    if (result.success) {
      setPin('');
      setError(null);
      setAttemptsRemaining(null);
      // Parent handles closing
    } else {
      setPin('');
      setError(result.error || 'Incorrect PIN');
      if (result.attemptsRemaining !== undefined) {
        setAttemptsRemaining(result.attemptsRemaining);
      }
      if (result.locked) {
        setAttemptsRemaining(0);
      }
    }
  };

  const handleClose = (open: boolean) => {
    if (!open) {
      setPin('');
      setError(null);
      setAttemptsRemaining(null);
    }
    onOpenChange(open);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-primary" />
            Confirm PIN to {actionLabel}
          </DialogTitle>
          <DialogDescription>
            Enter your 4-digit admin PIN to {actionLabel.toLowerCase()} <span className="font-semibold">{targetUserEmail}</span>.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <Input
            type="password"
            maxLength={4}
            placeholder="••••"
            value={pin}
            onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
            className="text-center text-lg tracking-[0.5em]"
            autoFocus
            onKeyDown={e => { if (e.key === 'Enter' && pin.length === 4) handleVerify(); }}
          />
          {error && (
            <div className="flex items-center gap-2 text-destructive text-sm">
              <AlertTriangle className="w-4 h-4" />
              <span>{error}</span>
              {attemptsRemaining !== null && attemptsRemaining > 0 && (
                <span className="text-muted-foreground">({attemptsRemaining} attempts remaining)</span>
              )}
            </div>
          )}
          {attemptsRemaining === 0 && (
            <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3 text-sm text-destructive">
              Your account has been locked due to too many failed attempts. Contact the Master Admin to unlock your account.
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => handleClose(false)}>Cancel</Button>
          <Button
            onClick={handleVerify}
            disabled={isVerifying || pin.length !== 4 || attemptsRemaining === 0}
            className="bg-destructive hover:bg-destructive/90"
          >
            {isVerifying ? 'Verifying...' : `Confirm ${actionLabel}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
