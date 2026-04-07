import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

import { ShieldCheck, UserPlus, Trash2, RefreshCw, AlertTriangle, Crown, ArrowRightLeft, Unlock, KeyRound } from 'lucide-react';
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
import { PinVerifyDialog } from './PinVerifyDialog';
import { PinSetupDialog } from './PinSetupDialog';

interface UserProfile {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
}

interface AdminUser {
  id: string;
  user_id: string;
  role: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
}

interface LockedAdmin {
  user_id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
}

interface AdminManagerProps {
  currentUserId: string;
}

export const AdminManager = ({ currentUserId }: AdminManagerProps) => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [isPromoting, setIsPromoting] = useState(false);
  const [lockedAdmins, setLockedAdmins] = useState<LockedAdmin[]>([]);
  const [showPinSetup, setShowPinSetup] = useState(false);
  const [pinVerifyTarget, setPinVerifyTarget] = useState<{ adminId: string; userId: string; email: string } | null>(null);
  const [transferTarget, setTransferTarget] = useState<string>('');
  const [showTransferConfirm, setShowTransferConfirm] = useState(false);

  const { isMasterAdmin, masterAdminUserId, hasPin, isLocked, setPin, verifyPin, unlockAdmin, transferMasterAdmin, refetch } = useMasterAdmin(currentUserId);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('id, email, first_name, last_name')
        .order('email');

      if (profilesError) throw profilesError;

      const { data: rolesData, error: rolesError } = await supabase
        .from('user_roles')
        .select('*')
        .eq('role', 'admin');

      if (rolesError) throw rolesError;

      const adminsWithProfiles: AdminUser[] = (rolesData || []).map(role => {
        const profile = profilesData?.find(p => p.id === role.user_id);
        return {
          ...role,
          email: profile?.email || 'Unknown',
          first_name: profile?.first_name || null,
          last_name: profile?.last_name || null
        };
      });

      setUsers(profilesData || []);
      setAdmins(adminsWithProfiles);

      // If master admin, fetch locked accounts
      if (isMasterAdmin) {
        const { data: lockedData } = await supabase
          .from('admin_pins')
          .select('user_id, is_locked')
          .eq('is_locked', true);

        if (lockedData && lockedData.length > 0) {
          const locked: LockedAdmin[] = lockedData.map(l => {
            const profile = profilesData?.find(p => p.id === l.user_id);
            return {
              user_id: l.user_id,
              email: profile?.email || 'Unknown',
              first_name: profile?.first_name || null,
              last_name: profile?.last_name || null,
            };
          });
          setLockedAdmins(locked);
        } else {
          setLockedAdmins([]);
        }
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load admin data');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePromoteToAdmin = async () => {
    if (!selectedUserId) {
      toast.error('Please select a user to promote');
      return;
    }
    if (admins.some(a => a.user_id === selectedUserId)) {
      toast.error('This user is already an admin');
      return;
    }

    setIsPromoting(true);
    try {
      const { error } = await supabase
        .from('user_roles')
        .insert({ user_id: selectedUserId, role: 'admin' });

      if (error) throw error;

      // Auto-grant all modules to new admin
      const modules = ['extracta', 'axiom', 'kratos_gpt', 'prometheus'];
      const toInsert = modules.map(m => ({ user_id: selectedUserId, module: m, granted_by: currentUserId }));
      await supabase.from('module_access').upsert(toInsert, { onConflict: 'user_id,module' });

      toast.success('User promoted to admin with full module access');
      setSelectedUserId('');
      fetchData();
    } catch (error: any) {
      console.error('Error promoting user:', error);
      toast.error(`Failed to promote user: ${error.message}`);
    } finally {
      setIsPromoting(false);
    }
  };

  const handleRemoveClick = (admin: AdminUser) => {
    if (admin.user_id === currentUserId) {
      toast.error('You cannot remove your own admin privileges');
      return;
    }
    if (admin.user_id === masterAdminUserId) {
      toast.error('The Master Admin cannot be removed');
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
    setPinVerifyTarget({ adminId: admin.id, userId: admin.user_id, email: admin.email });
  };

  const handlePinVerifiedForRemoval = async (pin: string) => {
    const result = await verifyPin(pin);
    if (result.success && pinVerifyTarget) {
      await handleRemoveAdmin(pinVerifyTarget.adminId);
      setPinVerifyTarget(null);
    }
    return result;
  };

  const handleRemoveAdmin = async (adminId: string) => {
    try {
      const { error } = await supabase
        .from('user_roles')
        .delete()
        .eq('id', adminId);

      if (error) throw error;
      toast.success('Admin privileges removed');
      fetchData();
    } catch (error: any) {
      console.error('Error removing admin:', error);
      toast.error(`Failed to remove admin: ${error.message}`);
    }
  };

  const handleUnlockAdmin = async (targetUserId: string) => {
    const result = await unlockAdmin(targetUserId);
    if (result.success) {
      toast.success('Admin account unlocked');
      fetchData();
    } else {
      toast.error(result.error || 'Failed to unlock account');
    }
  };

  const handleTransfer = async () => {
    if (!transferTarget) return;
    const result = await transferMasterAdmin(transferTarget);
    if (result.success) {
      toast.success('Master Admin title transferred');
      setShowTransferConfirm(false);
      setTransferTarget('');
      refetch();
      fetchData();
    } else {
      toast.error(result.error || 'Failed to transfer');
    }
  };

  const getDisplayName = (user: { email: string; first_name: string | null; last_name: string | null }) => {
    if (user.first_name || user.last_name) {
      return `${user.first_name || ''} ${user.last_name || ''}`.trim();
    }
    return user.email;
  };

  const nonAdminUsers = users.filter(u => !admins.some(a => a.user_id === u.id));
  const otherAdmins = admins.filter(a => a.user_id !== currentUserId);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-4">
        <ShieldCheck className="w-6 h-6 text-primary" />
        <h2 className="text-xl font-semibold text-foreground">Admin Management</h2>
      </div>

      <p className="text-sm text-muted-foreground mb-4">
        Manage administrator privileges. A 4-digit PIN is required to remove admins.
        After 5 incorrect PIN attempts, your account will be locked.
      </p>

      {/* PIN Setup Banner */}
      {!hasPin && (
        <div className="bg-accent/10 border border-accent/20 rounded-lg p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-primary" />
            <span className="text-sm font-medium text-foreground">
              Set a 4-digit PIN to manage admin privileges.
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
            Your account is locked due to too many failed PIN attempts. Contact the Master Admin.
          </p>
        </div>
      )}

      {/* Master Admin: Locked Accounts */}
      {isMasterAdmin && lockedAdmins.length > 0 && (
        <div className="bg-destructive/5 border border-destructive/20 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="w-5 h-5 text-destructive" />
            <h3 className="font-semibold text-foreground">Locked Admin Accounts</h3>
          </div>
          <div className="space-y-2">
            {lockedAdmins.map(la => (
              <div key={la.user_id} className="flex items-center justify-between bg-background rounded p-2">
                <span className="text-sm">{getDisplayName(la)} ({la.email})</span>
                <Button size="sm" variant="outline" onClick={() => handleUnlockAdmin(la.user_id)}>
                  <Unlock className="w-4 h-4 mr-1" /> Unlock
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Master Admin: Transfer Title */}
      {isMasterAdmin && (
        <div className="bg-accent/10 border border-accent/20 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-3">
            <Crown className="w-5 h-5 text-primary" />
            <h3 className="font-semibold text-foreground">Master Admin Controls</h3>
          </div>
          <p className="text-sm text-muted-foreground mb-3">
            You are the Master Admin. Your account cannot be removed or deactivated by anyone. 
            You can transfer this title to another admin.
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <Select value={transferTarget} onValueChange={setTransferTarget}>
                <SelectTrigger>
                  <SelectValue placeholder="Select admin to transfer Master title to" />
                </SelectTrigger>
                <SelectContent>
                  {otherAdmins.length === 0 ? (
                    <SelectItem value="no-admins" disabled>No other admins available</SelectItem>
                  ) : (
                    otherAdmins.map(a => (
                      <SelectItem key={a.user_id} value={a.user_id}>
                        {getDisplayName(a)} ({a.email})
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
            <AlertDialog open={showTransferConfirm} onOpenChange={setShowTransferConfirm}>
              <AlertDialogTrigger asChild>
                <Button
                  variant="outline"
                  disabled={!transferTarget}
                  className="border-accent/30 text-accent hover:bg-accent/10"
                >
                  <ArrowRightLeft className="w-4 h-4 mr-2" />
                  Transfer Title
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Transfer Master Admin Title?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action is irreversible from your end. The new Master Admin will have ultimate control 
                    and you will become a regular admin. Are you absolutely sure?
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleTransfer} className="bg-accent hover:bg-accent/90 text-accent-foreground">
                    Confirm Transfer
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      )}

      {/* Promote User to Admin */}
      <div className="bg-muted/30 p-4 rounded-lg">
        <div className="flex items-center gap-2 mb-3">
          <UserPlus className="w-5 h-5 text-primary" />
          <h3 className="font-semibold text-foreground">Promote User to Admin</h3>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <Select value={selectedUserId} onValueChange={setSelectedUserId}>
              <SelectTrigger>
                <SelectValue placeholder="Select a user to promote" />
              </SelectTrigger>
              <SelectContent>
                {nonAdminUsers.length === 0 ? (
                  <SelectItem value="no-users" disabled>All users are already admins</SelectItem>
                ) : (
                  nonAdminUsers.map(user => (
                    <SelectItem key={user.id} value={user.id}>
                      <span>{getDisplayName(user)}</span>
                      <span className="text-muted-foreground ml-2">({user.email})</span>
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>
          <Button onClick={handlePromoteToAdmin} disabled={isPromoting || !selectedUserId} className="bg-primary hover:bg-primary/90">
            {isPromoting ? (
              <><RefreshCw className="w-4 h-4 mr-2 animate-spin" /> Promoting...</>
            ) : (
              <><ShieldCheck className="w-4 h-4 mr-2" /> Promote to Admin</>
            )}
          </Button>
        </div>
      </div>

      {/* Current Admins List */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-foreground">Current Administrators</h3>
          <div className="flex gap-2">
            {hasPin && (
              <Button variant="outline" size="sm" onClick={() => setShowPinSetup(true)}>
                <KeyRound className="w-4 h-4 mr-2" />
                Change PIN
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={fetchData} disabled={isLoading}>
              <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="text-center py-8">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto text-primary" />
            <p className="mt-2 text-muted-foreground">Loading admins...</p>
          </div>
        ) : admins.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <AlertTriangle className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>No administrators found.</p>
          </div>
        ) : (
          <div className="border rounded-lg overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead className="hidden sm:table-cell">Email</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {admins.map(admin => (
                  <TableRow key={admin.id}>
                    <TableCell className="font-medium">
                      <div>
                        {getDisplayName(admin)}
                        {admin.user_id === currentUserId && (
                          <span className="ml-2 text-xs bg-primary/10 text-primary px-2 py-0.5 rounded">You</span>
                        )}
                        {admin.user_id === masterAdminUserId && (
                          <span className="ml-2 text-xs bg-accent/10 text-accent px-2 py-0.5 rounded inline-flex items-center gap-1">
                            <Crown className="w-3 h-3" /> Master
                          </span>
                        )}
                        <p className="text-xs text-muted-foreground sm:hidden mt-0.5">{admin.email}</p>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground hidden sm:table-cell">{admin.email}</TableCell>
                    <TableCell className="text-right">
                      {admin.user_id === masterAdminUserId ? (
                        <span className="text-xs text-muted-foreground">Master Admin (protected)</span>
                      ) : admin.user_id === currentUserId ? (
                        <span className="text-xs text-muted-foreground">Cannot remove self</span>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveClick(admin)}
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="w-4 h-4 mr-1" />
                          Remove
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <div className="bg-accent/10 border border-accent/20 rounded-lg p-4 mt-6">
        <p className="text-sm text-foreground">
          <strong>Note:</strong> To make a new user an admin, they must first sign up with an invitation.
          Once registered, you can promote them to admin here.
        </p>
      </div>

      <PinSetupDialog open={showPinSetup} onOpenChange={setShowPinSetup} onSetPin={setPin} />

      {pinVerifyTarget && (
        <PinVerifyDialog
          open={!!pinVerifyTarget}
          onOpenChange={(open) => { if (!open) setPinVerifyTarget(null); }}
          onVerify={handlePinVerifiedForRemoval}
          actionLabel="Remove Admin"
          targetUserEmail={pinVerifyTarget.email}
        />
      )}
    </div>
  );
};
