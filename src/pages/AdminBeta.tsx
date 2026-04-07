import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { toast } from 'sonner';
import { ArrowLeft, Send, Copy, Ban, CalendarPlus, CheckCircle, Clock, XCircle, AlertTriangle } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { ADMIN_EMAIL } from '@/lib/constants';

const MODULE_OPTIONS = [
  { value: 'extracta', label: 'Extracta' },
  { value: 'axiom', label: 'Axiom' },
  { value: 'kratos_gpt', label: 'Kratos GPT' },
  { value: 'prometheus', label: 'Prometheus' },
];

const TRIAL_LENGTHS = [
  { value: '7', label: '7 days' },
  { value: '14', label: '14 days' },
  { value: '30', label: '30 days' },
  { value: '60', label: '60 days' },
  { value: 'custom', label: 'Custom date' },
];

interface BetaInvite {
  id: string;
  email: string;
  modules: string[];
  expires_at: string;
  invite_token: string;
  status: string;
  invited_by: string;
  accepted_at: string | null;
  user_id: string | null;
  notes: string | null;
  created_at: string;
}

const AdminBeta = () => {
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();

  const [email, setEmail] = useState('');
  const [modules, setModules] = useState<string[]>([]);
  const [trialLength, setTrialLength] = useState('14');
  const [customDate, setCustomDate] = useState('');
  const [notes, setNotes] = useState('');
  const [sending, setSending] = useState(false);

  const [invites, setInvites] = useState<BetaInvite[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && user) {
      if (user.email !== ADMIN_EMAIL) {
        navigate('/app');
        return;
      }
      fetchInvites();
    }
  }, [user, authLoading]);

  const fetchInvites = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('beta_invites')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) setInvites(data as BetaInvite[]);
    setLoading(false);
  };

  const getExpiresAt = (): string => {
    if (trialLength === 'custom' && customDate) {
      return new Date(customDate).toISOString();
    }
    const days = parseInt(trialLength);
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString();
  };

  const handleSendInvite = async () => {
    if (!email || !email.includes('@')) {
      toast.error('Enter a valid email address');
      return;
    }
    if (modules.length === 0) {
      toast.error('Select at least one module');
      return;
    }
    if (trialLength === 'custom' && !customDate) {
      toast.error('Select a custom expiration date');
      return;
    }

    setSending(true);
    try {
      const { data, error } = await supabase.functions.invoke('invite-beta-user', {
        body: {
          email: email.toLowerCase(),
          modules,
          expires_at: getExpiresAt(),
          notes: notes || null,
        },
      });

      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);

      if (data?.warning) {
        toast.warning(data.warning);
        if (data.invite_url) {
          await navigator.clipboard.writeText(data.invite_url);
          toast.info('Invite URL copied to clipboard');
        }
      } else {
        toast.success(data?.message || 'Invite sent!');
      }

      setEmail('');
      setModules([]);
      setNotes('');
      fetchInvites();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to send invite';
      toast.error(message);
    } finally {
      setSending(false);
    }
  };

  const handleRevoke = async (invite: BetaInvite) => {
    setActionLoading(invite.id);
    const { error } = await supabase
      .from('beta_invites')
      .update({ status: 'revoked', updated_at: new Date().toISOString() })
      .eq('id', invite.id);

    if (error) toast.error('Failed to revoke');
    else {
      toast.success(`Revoked invite for ${invite.email}`);
      fetchInvites();
    }
    setActionLoading(null);
  };

  const handleCopyLink = async (invite: BetaInvite) => {
    const url = `${window.location.origin}/beta-invite?token=${invite.invite_token}`;
    await navigator.clipboard.writeText(url);
    toast.success('Invite link copied!');
  };

  const handleExtend = async (invite: BetaInvite, newDate: string) => {
    setActionLoading(invite.id);
    const { error } = await supabase
      .from('beta_invites')
      .update({ expires_at: new Date(newDate).toISOString(), updated_at: new Date().toISOString() })
      .eq('id', invite.id);

    if (error) toast.error('Failed to extend');
    else {
      toast.success('Expiry date updated');
      fetchInvites();
    }
    setActionLoading(null);
  };

  const toggleModule = (mod: string) => {
    setModules((prev) =>
      prev.includes(mod) ? prev.filter((m) => m !== mod) : [...prev, mod]
    );
  };

  const getStatusBadge = (invite: BetaInvite) => {
    const isExpired = new Date(invite.expires_at) < new Date();

    if (invite.status === 'revoked') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground">
          <XCircle className="w-3 h-3" /> Revoked
        </span>
      );
    }
    if (invite.status === 'accepted' && isExpired) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-700">
          <AlertTriangle className="w-3 h-3" /> Expired
        </span>
      );
    }
    if (invite.status === 'accepted') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
          <CheckCircle className="w-3 h-3" /> Active
        </span>
      );
    }
    if (isExpired) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-700">
          <AlertTriangle className="w-3 h-3" /> Expired
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-700">
        <Clock className="w-3 h-3" /> Pending
      </span>
    );
  };

  if (authLoading) return <LoadingSpinner size="xl" text="Loading..." fullScreen />;
  if (!user || user.email !== ADMIN_EMAIL) return null;

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        <header className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-display font-bold text-primary">Beta Invite Manager</h1>
          <Button variant="outline" onClick={() => navigate('/app')}>
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Dashboard
          </Button>
        </header>

        {/* Send New Invite */}
        <div className="bg-card border border-border rounded-xl p-6 mb-8 shadow-sm">
          <h2 className="text-lg font-semibold text-foreground mb-4">Send New Beta Invite</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Email</label>
              <Input
                type="email"
                placeholder="user@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Trial Length</label>
              <Select value={trialLength} onValueChange={setTrialLength}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TRIAL_LENGTHS.map((t) => (
                    <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {trialLength === 'custom' && (
            <div className="mb-4">
              <label className="text-sm font-medium text-foreground mb-1 block">Custom Expiry Date</label>
              <Input
                type="date"
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
              />
            </div>
          )}

          <div className="mb-4">
            <label className="text-sm font-medium text-foreground mb-2 block">Modules</label>
            <div className="flex flex-wrap gap-4">
              {MODULE_OPTIONS.map((mod) => (
                <label key={mod.value} className="flex items-center gap-2 cursor-pointer">
                  <Checkbox
                    checked={modules.includes(mod.value)}
                    onCheckedChange={() => toggleModule(mod.value)}
                  />
                  <span className="text-sm text-foreground">{mod.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="mb-4">
            <label className="text-sm font-medium text-foreground mb-1 block">Internal Notes (optional)</label>
            <Textarea
              placeholder="Notes about this tester (never shown to user)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
            />
          </div>

          <Button onClick={handleSendInvite} disabled={sending} variant="gold" className="font-bold">
            <Send className="w-4 h-4 mr-2" />
            {sending ? 'Sending...' : 'Send Invite'}
          </Button>
        </div>

        {/* Invite Tracker */}
        <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-foreground mb-4">Invite Tracker</h2>

          {loading ? (
            <LoadingSpinner text="Loading invites..." />
          ) : invites.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No beta invites yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="py-2 px-3 text-muted-foreground font-medium">Email</th>
                    <th className="py-2 px-3 text-muted-foreground font-medium">Modules</th>
                    <th className="py-2 px-3 text-muted-foreground font-medium">Expires</th>
                    <th className="py-2 px-3 text-muted-foreground font-medium">Status</th>
                    <th className="py-2 px-3 text-muted-foreground font-medium">Invited</th>
                    <th className="py-2 px-3 text-muted-foreground font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {invites.map((invite) => {
                    const isExpired = new Date(invite.expires_at) < new Date();
                    const canRevoke = invite.status !== 'revoked';
                    const canCopy = invite.status === 'pending' && !isExpired;
                    const canExtend = invite.status !== 'revoked';

                    return (
                      <tr key={invite.id} className="border-b border-border/50 hover:bg-muted/30">
                        <td className="py-3 px-3 text-foreground">{invite.email}</td>
                        <td className="py-3 px-3">
                          <div className="flex flex-wrap gap-1">
                            {(invite.modules || []).map((m) => (
                              <span key={m} className="text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded">
                                {MODULE_OPTIONS.find((o) => o.value === m)?.label || m}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-foreground whitespace-nowrap">
                          {new Date(invite.expires_at).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </td>
                        <td className="py-3 px-3">{getStatusBadge(invite)}</td>
                        <td className="py-3 px-3 text-muted-foreground whitespace-nowrap">
                          {new Date(invite.created_at).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-1.5">
                            {canRevoke && (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                                onClick={() => handleRevoke(invite)}
                                disabled={actionLoading === invite.id}
                              >
                                <Ban className="w-3 h-3 mr-1" /> Revoke
                              </Button>
                            )}
                            {canCopy && (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 px-2 text-xs"
                                onClick={() => handleCopyLink(invite)}
                              >
                                <Copy className="w-3 h-3 mr-1" /> Link
                              </Button>
                            )}
                            {canExtend && (
                              <div className="flex items-center gap-1">
                                <Input
                                  type="date"
                                  className="h-7 w-32 text-xs"
                                  min={new Date().toISOString().split('T')[0]}
                                  onChange={(e) => {
                                    if (e.target.value) handleExtend(invite, e.target.value);
                                  }}
                                />
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminBeta;
