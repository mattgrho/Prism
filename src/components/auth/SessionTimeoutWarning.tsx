import { useState, useEffect, useCallback } from 'react';
import { Session } from '@supabase/supabase-js';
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
import { Clock } from 'lucide-react';
import { toast } from 'sonner';

interface SessionTimeoutWarningProps {
  session: Session | null;
}

const WARNING_THRESHOLD_MS = 15 * 60 * 1000; // 15 minutes before expiry
const CHECK_INTERVAL_MS = 30 * 1000; // Check every 30 seconds
const BACKGROUND_REFRESH_MS = 30 * 60 * 1000; // Refresh token every 30 minutes

export const SessionTimeoutWarning = ({ session }: SessionTimeoutWarningProps) => {
  const [showWarning, setShowWarning] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState<number>(0);
  const [isExtending, setIsExtending] = useState(false);

  const checkSessionExpiry = useCallback(() => {
    if (!session?.expires_at) return;

    const expiresAt = session.expires_at * 1000; // Convert to milliseconds
    const now = Date.now();
    const remaining = expiresAt - now;

    setTimeRemaining(remaining);

    if (remaining <= WARNING_THRESHOLD_MS && remaining > 0) {
      setShowWarning(true);
    } else if (remaining <= 0) {
      // Session has expired
      setShowWarning(false);
    }
  }, [session]);

  // Background token refresh - refresh proactively before expiry
  useEffect(() => {
    if (!session) return;

    const refreshInterval = setInterval(async () => {
      try {
        const { error } = await supabase.auth.refreshSession();
        if (error) {
          console.warn('Background session refresh failed:', error.message);
        }
      } catch (e) {
        console.warn('Background refresh error:', e);
      }
    }, BACKGROUND_REFRESH_MS);

    return () => clearInterval(refreshInterval);
  }, [session]);

  useEffect(() => {
    if (!session) {
      setShowWarning(false);
      return;
    }

    // Initial check
    checkSessionExpiry();

    // Set up interval to check periodically
    const interval = setInterval(checkSessionExpiry, CHECK_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [session, checkSessionExpiry]);

  // Update countdown every second when warning is shown
  useEffect(() => {
    if (!showWarning) return;

    const interval = setInterval(() => {
      if (session?.expires_at) {
        const remaining = session.expires_at * 1000 - Date.now();
        setTimeRemaining(remaining);

        if (remaining <= 0) {
          setShowWarning(false);
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [showWarning, session]);

  const handleExtendSession = async () => {
    setIsExtending(true);
    try {
      const { data, error } = await supabase.auth.refreshSession();
      
      if (error) {
        toast.error('Failed to extend session. Please sign in again.');
        console.error('Session refresh error:', error);
      } else if (data.session) {
        toast.success('Session extended successfully!');
        setShowWarning(false);
      }
    } catch (error) {
      toast.error('Failed to extend session');
      console.error('Session extension error:', error);
    } finally {
      setIsExtending(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setShowWarning(false);
  };

  const formatTimeRemaining = (ms: number): string => {
    if (ms <= 0) return '0:00';
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  if (!showWarning) return null;

  return (
    <AlertDialog open={showWarning} onOpenChange={setShowWarning}>
      <AlertDialogContent className="max-w-md">
        <AlertDialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-full bg-warning/10 flex items-center justify-center">
              <Clock className="w-6 h-6 text-warning" />
            </div>
            <AlertDialogTitle className="text-xl">Session Expiring Soon</AlertDialogTitle>
          </div>
          <AlertDialogDescription className="text-base">
            Your session will expire in{' '}
            <span className="font-bold text-foreground">
              {formatTimeRemaining(timeRemaining)}
            </span>
            . Would you like to extend your session?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2 sm:gap-0">
          <AlertDialogCancel onClick={handleSignOut} disabled={isExtending}>
            Sign Out
          </AlertDialogCancel>
          <AlertDialogAction onClick={handleExtendSession} disabled={isExtending}>
            {isExtending ? 'Extending...' : 'Extend Session'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
