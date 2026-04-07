import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { RefreshCw, Users, Search, ShieldOff, ShieldCheck, KeyRound, Crown, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useMasterAdmin } from '@/hooks/useMasterAdmin';
import { PinSetupDialog } from './PinSetupDialog';
import { PinVerifyDialog } from './PinVerifyDialog';

interface UserProfile {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  is_active: boolean;
  created_at: string;
}

interface UserManagerProps {
  currentUserId: string;
}

export const UserManager = ({ currentUserId }: UserManagerProps) => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [showPinSetup, setShowPinSetup] = useState(false);
  const [pinVerifyTarget, setPinVerifyTarget] = useState<{ userId: string; email: string; isActive: boolean } | null>(null);

  const { isMasterAdmin, masterAdminUserId, hasPin, isLocked, setPin, verifyPin } = useMasterAdmin(currentUserId);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, email, first_name, last_name, is_active, created_at')
        .order('email');

      if (error) throw error;
      setUsers(data || []);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast.error('Failed to load users');
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleActive = async (userId: string, currentlyActive: boolean) => {
    setTogglingId(userId);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ is_active: !currentlyActive })
        .eq('id', userId);

      if (error) throw error;

      toast.success(currentlyActive ? 'User deactivated' : 'User re-enabled');
      setUsers(prev =>
        prev.map(u => u.id === userId ? { ...u, is_active: !currentlyActive } : u)
      );
    } catch (error: any) {
      console.error('Error toggling user status:', error);
      toast.error(`Failed to update user: ${error.message}`);
    } finally {
      setTogglingId(null);
    }
  };

  const handleActionClick = (user: UserProfile) => {
    if (user.id === currentUserId) {
      toast.error('You cannot deactivate your own account');
      return;
    }
    if (user.id === masterAdminUserId) {
      toast.error('The Master Admin account cannot be deactivated');
      return;
    }
    if (isLocked) {
      toast.error('Your account is locked. Contact the Master Admin.');
      return;
    }
    if (!hasPin) {
      toast.error('You must set an admin PIN before performing this action');
      setShowPinSetup(true);
      return;
    }
    // Open PIN verification dialog
    setPinVerifyTarget({ userId: user.id, email: user.email, isActive: user.is_active });
  };

  const handlePinVerified = async (pin: string) => {
    const result = await verifyPin(pin);
    if (result.success && pinVerifyTarget) {
      await handleToggleActive(pinVerifyTarget.userId, pinVerifyTarget.isActive);
      setPinVerifyTarget(null);
    }
    return result;
  };

  const handleDeleteUser = async (user: UserProfile) => {
    if (user.id === currentUserId) {
      toast.error('You cannot delete your own account');
      return;
    }
    if (user.id === masterAdminUserId) {
      toast.error('The Master Admin account cannot be deleted');
      return;
    }
    if (!confirm(`PERMANENTLY DELETE "${user.email}"? This will remove ALL their data (jobs, proposals, supplements, etc.) and their auth account. This cannot be undone.`)) return;

    setDeletingId(user.id);
    try {
      const { data, error } = await supabase.functions.invoke('master-admin-delete', {
        body: { action: 'delete_user', target_id: user.id },
      });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Delete failed');
      toast.success(`User "${user.email}" permanently deleted`);
      setUsers(prev => prev.filter(u => u.id !== user.id));
    } catch (error: any) {
      console.error('Error deleting user:', error);
      toast.error(`Failed to delete user: ${error.message}`);
    } finally {
      setDeletingId(null);
    }
  };

  const getDisplayName = (user: UserProfile) => {
    if (user.first_name || user.last_name) {
      return `${user.first_name || ''} ${user.last_name || ''}`.trim();
    }
    return user.email;
  };

  const filteredUsers = users.filter(u => {
    const term = search.toLowerCase();
    return (
      u.email.toLowerCase().includes(term) ||
      (u.first_name || '').toLowerCase().includes(term) ||
      (u.last_name || '').toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-4">
        <Users className="w-6 h-6 text-primary" />
        <h2 className="text-xl font-display font-semibold text-foreground">User Management</h2>
      </div>

      <p className="text-sm text-muted-foreground mb-4">
        Deactivate users to block their access without deleting their account. Re-enable at any time.
        A 4-digit PIN is required to perform these actions.
      </p>

      {/* PIN Setup Banner */}
      {!hasPin && (
        <div className="bg-accent/10 border border-accent/20 rounded-lg p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-primary" />
            <span className="text-sm font-medium text-foreground">
              You need to set a 4-digit PIN before you can manage users.
            </span>
          </div>
          <Button size="sm" onClick={() => setShowPinSetup(true)}>
            <KeyRound className="w-4 h-4 mr-2" />
            Set PIN
          </Button>
        </div>
      )}

      {isLocked && (
        <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
          <p className="text-sm text-destructive font-medium">
            Your account is locked due to too many failed PIN attempts. Contact the Master Admin to unlock.
          </p>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search users..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-2">
          {hasPin && (
            <Button variant="outline" size="sm" onClick={() => setShowPinSetup(true)}>
              <KeyRound className="w-4 h-4 mr-2" />
              Change PIN
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={fetchUsers} disabled={isLoading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-8">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto text-primary" />
          <p className="mt-2 text-muted-foreground">Loading users...</p>
        </div>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.map(u => (
                <TableRow key={u.id} className={!u.is_active ? 'opacity-60' : ''}>
                  <TableCell className="font-medium">
                    {getDisplayName(u)}
                    {u.id === currentUserId && (
                      <span className="ml-2 text-xs bg-primary/10 text-primary px-2 py-0.5 rounded">You</span>
                    )}
                    {u.id === masterAdminUserId && (
                      <span className="ml-2 text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded inline-flex items-center gap-1">
                        <Crown className="w-3 h-3" /> Master
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{u.email}</TableCell>
                  <TableCell>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                      u.is_active
                        ? 'bg-green-100 text-green-700'
                        : 'bg-red-100 text-red-700'
                    }`}>
                      {u.is_active ? 'Active' : 'Deactivated'}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    {u.id === currentUserId ? (
                      <span className="text-xs text-muted-foreground">Cannot modify self</span>
                    ) : u.id === masterAdminUserId ? (
                      <span className="text-xs text-muted-foreground">Master Admin (protected)</span>
                    ) : (
                      <div className="flex items-center gap-1 justify-end">
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={togglingId === u.id}
                          onClick={() => handleActionClick(u)}
                          className={u.is_active
                            ? 'text-destructive hover:text-destructive hover:bg-destructive/10'
                            : 'text-green-600 hover:text-green-700 hover:bg-green-50'
                          }
                        >
                          {u.is_active ? (
                            <><ShieldOff className="w-4 h-4 mr-1" /> Deactivate</>
                          ) : (
                            <><ShieldCheck className="w-4 h-4 mr-1" /> Re-enable</>
                          )}
                        </Button>
                        {isMasterAdmin && (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={deletingId === u.id}
                            onClick={() => handleDeleteUser(u)}
                            className="text-destructive hover:text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 className="w-4 h-4 mr-1" />
                            {deletingId === u.id ? 'Deleting...' : 'Delete'}
                          </Button>
                        )}
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <PinSetupDialog open={showPinSetup} onOpenChange={setShowPinSetup} onSetPin={setPin} />

      {pinVerifyTarget && (
        <PinVerifyDialog
          open={!!pinVerifyTarget}
          onOpenChange={(open) => { if (!open) setPinVerifyTarget(null); }}
          onVerify={handlePinVerified}
          actionLabel={pinVerifyTarget.isActive ? 'Deactivate' : 'Re-enable'}
          targetUserEmail={pinVerifyTarget.email}
        />
      )}
    </div>
  );
};
