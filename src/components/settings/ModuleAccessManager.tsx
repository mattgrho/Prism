import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { RefreshCw, Shield, Crown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

const MODULES = [
  { key: 'extracta', label: 'Extracta' },
  { key: 'axiom', label: 'Axiom' },
  { key: 'kratos_gpt', label: 'Kratos GPT' },
  { key: 'prometheus', label: 'Prometheus' },
] as const;

interface UserRow {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  isAdmin: boolean;
  modules: string[];
}

interface ModuleAccessManagerProps {
  currentUserId: string;
}

export const ModuleAccessManager = ({ currentUserId }: ModuleAccessManagerProps) => {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [toggling, setToggling] = useState<string | null>(null);
  const [masterAdminId, setMasterAdminId] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [profilesRes, rolesRes, accessRes, masterRes] = await Promise.all([
        supabase.from('profiles').select('id, email, first_name, last_name').eq('is_active', true).order('email'),
        supabase.from('user_roles').select('user_id, role').eq('role', 'admin'),
        supabase.from('module_access').select('user_id, module'),
        supabase.from('master_admin').select('user_id').limit(1).single(),
      ]);

      const adminIds = new Set((rolesRes.data || []).map(r => r.user_id));
      const accessMap: Record<string, string[]> = {};
      (accessRes.data || []).forEach(r => {
        if (!accessMap[r.user_id]) accessMap[r.user_id] = [];
        accessMap[r.user_id].push(r.module);
      });

      if (masterRes.data) setMasterAdminId(masterRes.data.user_id);

      const rows: UserRow[] = (profilesRes.data || [])
        .filter(p => p.id !== masterRes.data?.user_id) // exclude master admin
        .map(p => ({
          id: p.id,
          email: p.email,
          first_name: p.first_name,
          last_name: p.last_name,
          isAdmin: adminIds.has(p.id),
          modules: accessMap[p.id] || [],
        }));

      // Sort: admins first, then by email
      rows.sort((a, b) => {
        if (a.isAdmin !== b.isAdmin) return a.isAdmin ? -1 : 1;
        return a.email.localeCompare(b.email);
      });

      setUsers(rows);
    } catch (error) {
      console.error('Error fetching module access data:', error);
      toast.error('Failed to load module access data');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleModule = async (userId: string, module: string, currentlyEnabled: boolean) => {
    const key = `${userId}-${module}`;
    setToggling(key);
    try {
      if (currentlyEnabled) {
        const { error } = await supabase
          .from('module_access')
          .delete()
          .eq('user_id', userId)
          .eq('module', module);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('module_access')
          .insert({ user_id: userId, module, granted_by: currentUserId });
        if (error) throw error;
      }

      setUsers(prev => prev.map(u => {
        if (u.id !== userId) return u;
        return {
          ...u,
          modules: currentlyEnabled
            ? u.modules.filter(m => m !== module)
            : [...u.modules, module],
        };
      }));
    } catch (error: any) {
      console.error('Error toggling module access:', error);
      toast.error(`Failed to update access: ${error.message}`);
    } finally {
      setToggling(null);
    }
  };

  const toggleAllModules = async (userId: string, enable: boolean) => {
    const user = users.find(u => u.id === userId);
    if (!user) return;

    setToggling(`${userId}-all`);
    try {
      if (enable) {
        const toInsert = MODULES
          .filter(m => !user.modules.includes(m.key))
          .map(m => ({ user_id: userId, module: m.key, granted_by: currentUserId }));
        if (toInsert.length > 0) {
          const { error } = await supabase.from('module_access').insert(toInsert);
          if (error) throw error;
        }
      } else {
        const { error } = await supabase
          .from('module_access')
          .delete()
          .eq('user_id', userId);
        if (error) throw error;
      }

      setUsers(prev => prev.map(u => {
        if (u.id !== userId) return u;
        return { ...u, modules: enable ? MODULES.map(m => m.key) : [] };
      }));
    } catch (error: any) {
      console.error('Error toggling all modules:', error);
      toast.error(`Failed to update access: ${error.message}`);
    } finally {
      setToggling(null);
    }
  };

  const getDisplayName = (u: UserRow) => {
    if (u.first_name || u.last_name) return `${u.first_name || ''} ${u.last_name || ''}`.trim();
    return u.email;
  };

  const allEnabled = (u: UserRow) => MODULES.every(m => u.modules.includes(m.key));

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-4">
        <Shield className="w-6 h-6 text-primary" />
        <h2 className="text-xl font-display font-semibold text-foreground">Module Access Control</h2>
      </div>

      <p className="text-sm text-muted-foreground mb-4">
        Grant or revoke access to individual modules for admins and users. Granted access works independently of subscription plans.
      </p>

      <div className="flex justify-end mb-4">
        <Button variant="outline" size="sm" onClick={fetchData} disabled={isLoading}>
          <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center py-8">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto text-primary" />
          <p className="mt-2 text-muted-foreground">Loading...</p>
        </div>
      ) : (
        <div className="border rounded-lg overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[180px]">User</TableHead>
                <TableHead className="text-center">All</TableHead>
                {MODULES.map(m => (
                  <TableHead key={m.key} className="text-center min-w-[100px]">{m.label}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map(u => (
                <TableRow key={u.id}>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium text-foreground flex items-center gap-1.5">
                        {getDisplayName(u)}
                        {u.isAdmin && (
                          <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded font-semibold">
                            Admin
                          </span>
                        )}
                      </span>
                      <span className="text-xs text-muted-foreground">{u.email}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <Switch
                      checked={allEnabled(u)}
                      disabled={toggling?.startsWith(u.id)}
                      onCheckedChange={(checked) => toggleAllModules(u.id, checked)}
                    />
                  </TableCell>
                  {MODULES.map(m => (
                    <TableCell key={m.key} className="text-center">
                      <Switch
                        checked={u.modules.includes(m.key)}
                        disabled={toggling?.startsWith(u.id)}
                        onCheckedChange={() => toggleModule(u.id, m.key, u.modules.includes(m.key))}
                      />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
              {users.length === 0 && (
                <TableRow>
                  <TableCell colSpan={MODULES.length + 2} className="text-center py-8 text-muted-foreground">
                    No users found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
};
