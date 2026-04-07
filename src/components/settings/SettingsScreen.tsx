import { useState, useEffect } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, UserPlus, Users, X, RefreshCw, CheckCircle, Building2, Activity, ShieldCheck, Mail, MailCheck, MailOpen, MailX, Clock, Bell, DollarSign, TrendingUp, Bot, Palette, UserCog, LayoutTemplate, CreditCard, ShieldAlert, Database, Shield, Smartphone, BarChart3 } from 'lucide-react';
import { toast } from 'sonner';
import { CompanyManager } from './CompanyManager';
import { UserActivityViewer } from './UserActivityViewer';
import { AdminManager } from './AdminManager';
import { PriceListManager } from './PriceListManager';
import { LaborAdjustmentsManager } from './LaborAdjustmentsManager';
import { KronosPromptsManager } from './KronosPromptsManager';
import { CustomTradesManager } from './CustomTradesManager';
import { UserManager } from './UserManager';
import { RoofTemplateManager } from './RoofTemplateManager';
import { BillingManager } from './BillingManager';
import { ComplianceAuditViewer } from './ComplianceAuditViewer';
import { BrochureDownloadsViewer } from './BrochureDownloadsViewer';
import { XactimateCatalogManager } from './XactimateCatalogManager';
import { ModuleAccessManager } from './ModuleAccessManager';
import { useMasterAdmin } from '@/hooks/useMasterAdmin';

interface Company {
  id: string;
  name: string;
}

interface SettingsScreenProps {
  user: User;
  onBack: () => void;
}

interface InvitedUser {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  company: string | null;
  company_id: string | null;
  invited_at: string;
  status: string;
  completed_at: string | null;
  email_status: string | null;
  email_status_updated_at: string | null;
}

export const SettingsScreen = ({ user, onBack }: SettingsScreenProps) => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [emailToInvite, setEmailToInvite] = useState('');
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>('');
  const [status, setStatus] = useState('');
  const [invitedUsers, setInvitedUsers] = useState<InvitedUser[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [userCompanyId, setUserCompanyId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('invitations');
  const [sendingReminders, setSendingReminders] = useState(false);
  const { isMasterAdmin } = useMasterAdmin(user.id);

  useEffect(() => {
    fetchInvitedUsers();
    fetchCompanies();
    fetchUserCompany();
  }, []);

  const fetchUserCompany = async () => {
    const { data } = await supabase
      .from('user_companies')
      .select('company_id')
      .eq('user_id', user.id)
      .limit(1)
      .maybeSingle();
    if (data) setUserCompanyId(data.company_id);
  };

  // Auto-refresh email status every 30 seconds when on invitations tab
  useEffect(() => {
    if (activeTab !== 'invitations') return;
    
    const interval = setInterval(() => {
      fetchInvitedUsers();
    }, 30000);

    return () => clearInterval(interval);
  }, [activeTab]);

  const fetchCompanies = async () => {
    try {
      const { data, error } = await supabase
        .from('companies')
        .select('id, name')
        .order('name');
      
      if (error) throw error;
      setCompanies(data || []);
    } catch (error) {
      console.error('Error fetching companies:', error);
    }
  };

  const fetchInvitedUsers = async () => {
    try {
      const { data, error } = await supabase
        .from('pending_invites')
        .select('*')
        .order('invited_at', { ascending: false });

      if (error) throw error;
      setInvitedUsers(data || []);
    } catch (error) {
      console.error('Error fetching invites:', error);
    }
  };

  const handleInviteUser = async () => {
    if (!firstName.trim()) {
      setStatus('Please enter the first name.');
      return;
    }
    if (!lastName.trim()) {
      setStatus('Please enter the last name.');
      return;
    }
    if (!emailToInvite || !emailToInvite.includes('@')) {
      setStatus('Please enter a valid email address.');
      return;
    }

    setIsLoading(true);
    setStatus('Processing invitation...');

    // Get selected company name for display
    const selectedCompany = companies.find(c => c.id === selectedCompanyId);
    const companyName = selectedCompany?.name || '';

    try {
      // Check if user already exists
      const { data: existingInvite } = await supabase
        .from('pending_invites')
        .select('*')
        .eq('email', emailToInvite.toLowerCase())
        .single();

      if (existingInvite) {
        setStatus('This email has already been invited.');
        setIsLoading(false);
        return;
      }

      // Insert invite with all fields including company_id
      const { error } = await supabase
        .from('pending_invites')
        .insert({
          email: emailToInvite.toLowerCase(),
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          company: companyName,
          company_id: selectedCompanyId || null,
          invited_by: user.id,
          status: 'pending'
        });

      if (error) throw error;

      // Send invitation email with name
      try {
        const { error: emailError } = await supabase.functions.invoke('send-invitation-email', {
          body: {
            email: emailToInvite.toLowerCase(),
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            company: companyName,
            invitedBy: user.email || 'Admin',
            appUrl: window.location.origin
          }
        });
        
        if (emailError) {
          console.error('Email send error:', emailError);
          toast.warning(`Invitation created but email failed to send. User can still sign up.`);
        } else {
          toast.success(`Invitation email sent to ${firstName} ${lastName}`);
        }
      } catch (emailErr) {
        console.error('Email function error:', emailErr);
        toast.warning(`Invitation created but email notification failed.`);
      }

      setStatus(`Invitation sent to ${firstName} ${lastName}. They can now sign up with this email.`);
      setFirstName('');
      setLastName('');
      setEmailToInvite('');
      setSelectedCompanyId('');
      fetchInvitedUsers();
    } catch (error: any) {
      console.error('Invitation Error:', error);
      setStatus(`Failed to process invite: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelInvite = async (invite: InvitedUser) => {
    setActionLoading(invite.id);
    try {
      const { error } = await supabase
        .from('pending_invites')
        .delete()
        .eq('id', invite.id);

      if (error) throw error;
      
      toast.success(`Invitation for ${invite.email} cancelled`);
      setInvitedUsers(prev => prev.filter(i => i.id !== invite.id));
    } catch (error: any) {
      console.error('Cancel invite error:', error);
      toast.error(`Failed to cancel invite: ${error.message}`);
    } finally {
      setActionLoading(null);
    }
  };

  const handleResendInvite = async (invite: InvitedUser) => {
    setActionLoading(invite.id);
    try {
      const { error: emailError } = await supabase.functions.invoke('send-invitation-email', {
        body: {
          email: invite.email,
          firstName: invite.first_name || '',
          lastName: invite.last_name || '',
          company: invite.company || '',
          invitedBy: user.email || 'Admin',
          appUrl: window.location.origin
        }
      });
      
      if (emailError) {
        throw emailError;
      }
      
      toast.success(`Invitation resent to ${invite.email}`);
    } catch (error: any) {
      console.error('Resend invite error:', error);
      toast.error(`Failed to resend invite: ${error.message}`);
    } finally {
      setActionLoading(null);
    }
  };

  const getDisplayName = (invite: InvitedUser) => {
    if (invite.first_name && invite.last_name) {
      return `${invite.first_name} ${invite.last_name}`;
    }
    return invite.email;
  };

  const handleSendReminders = async () => {
    setSendingReminders(true);
    try {
      const { data, error } = await supabase.functions.invoke('send-reminder-email', {
        body: {
          appUrl: window.location.origin
        }
      });

      if (error) throw error;

      if (data?.count > 0) {
        toast.success(`Sent ${data.count} reminder email${data.count > 1 ? 's' : ''}`);
        fetchInvitedUsers();
      } else {
        toast.info('No pending invites need reminders (must be 3+ days old and unopened)');
      }
    } catch (error: any) {
      console.error('Send reminders error:', error);
      toast.error(`Failed to send reminders: ${error.message}`);
    } finally {
      setSendingReminders(false);
    }
  };

  const getEmailStatusBadge = (emailStatus: string | null) => {
    const statusConfig: Record<string, { icon: React.ReactNode; label: string; className: string }> = {
      pending: { icon: <Clock className="w-3 h-3" />, label: 'Pending', className: 'bg-muted text-muted-foreground' },
      sent: { icon: <Mail className="w-3 h-3" />, label: 'Sent', className: 'bg-primary/20 text-primary' },
      delivered: { icon: <MailCheck className="w-3 h-3" />, label: 'Delivered', className: 'bg-accent/20 text-accent' },
      opened: { icon: <MailOpen className="w-3 h-3" />, label: 'Opened', className: 'bg-secondary/20 text-secondary-foreground' },
      bounced: { icon: <MailX className="w-3 h-3" />, label: 'Bounced', className: 'bg-destructive/20 text-destructive' },
      complained: { icon: <MailX className="w-3 h-3" />, label: 'Spam', className: 'bg-destructive/20 text-destructive' },
      delayed: { icon: <Clock className="w-3 h-3" />, label: 'Delayed', className: 'bg-muted text-muted-foreground' },
    };
    
    const config = statusConfig[emailStatus || 'pending'] || statusConfig.pending;
    
    return (
      <span className={`px-2 py-0.5 rounded-full text-xs font-medium flex items-center gap-1 ${config.className}`}>
        {config.icon}
        {config.label}
      </span>
    );
  };

  return (
    <div className="dark p-4 md:p-8 w-full min-h-full flex flex-col bg-background overflow-y-auto">
      <header className="flex justify-between items-center mb-6">
        <h1 className="text-lg sm:text-2xl font-display font-bold text-primary">Admin Settings</h1>
        <Button
          onClick={onBack}
          variant="outline"
          className="px-3 py-2 text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4 sm:mr-2" />
          <span className="hidden sm:inline">Back to Dashboard</span>
        </Button>
      </header>

      <Tabs defaultValue="invitations" value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="mb-6 flex-nowrap overflow-x-auto max-w-full">
          <TabsTrigger value="invitations" className="flex items-center gap-1.5 whitespace-nowrap min-w-fit">
            <Users className="w-4 h-4" />
            <span className="hidden sm:inline">Team Invitations</span>
          </TabsTrigger>
          <TabsTrigger value="companies" className="flex items-center gap-1.5 whitespace-nowrap min-w-fit">
            <Building2 className="w-4 h-4" />
            <span className="hidden sm:inline">Companies</span>
          </TabsTrigger>
          <TabsTrigger value="activity" className="flex items-center gap-1.5 whitespace-nowrap min-w-fit">
            <Activity className="w-4 h-4" />
            <span className="hidden sm:inline">User Activity</span>
          </TabsTrigger>
          <TabsTrigger value="users" className="flex items-center gap-1.5 whitespace-nowrap min-w-fit">
            <UserCog className="w-4 h-4" />
            <span className="hidden sm:inline">Users</span>
          </TabsTrigger>
          <TabsTrigger value="admins" className="flex items-center gap-1.5 whitespace-nowrap min-w-fit">
            <ShieldCheck className="w-4 h-4" />
            <span className="hidden sm:inline">Admins</span>
          </TabsTrigger>
          <TabsTrigger value="pricing" className="flex items-center gap-1.5 whitespace-nowrap min-w-fit">
            <DollarSign className="w-4 h-4" />
            <span className="hidden sm:inline">Price Lists</span>
          </TabsTrigger>
          <TabsTrigger value="labor" className="flex items-center gap-1.5 whitespace-nowrap min-w-fit">
            <TrendingUp className="w-4 h-4" />
            <span className="hidden sm:inline">Labor Adjustments</span>
          </TabsTrigger>
          <TabsTrigger value="kronos" className="flex items-center gap-1.5 whitespace-nowrap min-w-fit">
            <Bot className="w-4 h-4" />
            <span className="hidden sm:inline">Kratos GPT</span>
          </TabsTrigger>
          <TabsTrigger value="custom-trades" className="flex items-center gap-1.5 whitespace-nowrap min-w-fit">
            <Palette className="w-4 h-4" />
            <span className="hidden sm:inline">Custom Trades</span>
          </TabsTrigger>
          <TabsTrigger value="roof-templates" className="flex items-center gap-1.5 whitespace-nowrap min-w-fit">
            <LayoutTemplate className="w-4 h-4" />
            <span className="hidden sm:inline">Roof Templates</span>
          </TabsTrigger>
          <TabsTrigger value="billing" className="flex items-center gap-1.5 whitespace-nowrap min-w-fit">
            <CreditCard className="w-4 h-4" />
            <span className="hidden sm:inline">Billing</span>
          </TabsTrigger>
          <TabsTrigger value="compliance" className="flex items-center gap-1.5 whitespace-nowrap min-w-fit">
            <ShieldAlert className="w-4 h-4" />
            <span className="hidden sm:inline">Compliance</span>
          </TabsTrigger>
          <TabsTrigger value="brochure-downloads" className="flex items-center gap-1.5 whitespace-nowrap min-w-fit">
            <BarChart3 className="w-4 h-4" />
            <span className="hidden sm:inline">Downloads</span>
          </TabsTrigger>
          <TabsTrigger value="xactimate-catalog" className="flex items-center gap-1.5 whitespace-nowrap min-w-fit">
            <Database className="w-4 h-4" />
            <span className="hidden sm:inline">Xactimate Catalog</span>
          </TabsTrigger>
          <TabsTrigger value="app" className="flex items-center gap-1.5 whitespace-nowrap min-w-fit">
            <Smartphone className="w-4 h-4" />
            <span className="hidden sm:inline">App</span>
          </TabsTrigger>
          {isMasterAdmin && (
            <TabsTrigger value="module-access" className="flex items-center gap-1.5 whitespace-nowrap min-w-fit">
              <Shield className="w-4 h-4" />
              <span className="hidden sm:inline">Module Access</span>
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="invitations">
          <div className="bg-card p-6 rounded-lg border border-border shadow-lg mb-8">
            <div className="flex items-center gap-2 mb-4">
              <UserPlus className="w-6 h-6 text-primary" />
              <h2 className="text-xl font-display font-semibold text-foreground">Invite New Team Member</h2>
            </div>
            <p className="mb-4 text-sm text-muted-foreground">
              Enter the user's details to invite them to the platform. They will receive an email invitation.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
              <Input
                type="text"
                placeholder="First Name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="input-field"
              />
              <Input
                type="text"
                placeholder="Last Name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="input-field"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
              <Input
                type="email"
                placeholder="Email Address"
                value={emailToInvite}
                onChange={(e) => setEmailToInvite(e.target.value)}
                className="input-field"
              />
              <Select value={selectedCompanyId} onValueChange={setSelectedCompanyId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Company (optional)" />
                </SelectTrigger>
                <SelectContent>
                  {companies.length === 0 ? (
                    <SelectItem value="no-companies" disabled>
                      No companies created yet
                    </SelectItem>
                  ) : (
                    companies.map(company => (
                      <SelectItem key={company.id} value={company.id}>
                        {company.name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
            <Button
              onClick={handleInviteUser}
              disabled={isLoading}
              variant="gold"
              className="w-full md:w-auto px-6 py-3 font-bold"
            >
              {isLoading ? 'Sending Invitation...' : 'Send Invitation'}
            </Button>
            {status && (
              <p 
                className={`mt-3 text-sm italic ${status.includes('Failed') ? 'text-destructive' : 'text-primary'}`}
              >
                {status}
              </p>
            )}
          </div>

          <div className="bg-card p-6 rounded-lg border border-border shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Users className="w-6 h-6 text-primary" />
                <h2 className="text-xl font-display font-semibold text-foreground">Invited Team Members</h2>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleSendReminders}
                disabled={sendingReminders}
                className="flex items-center gap-2"
              >
                <Bell className={`w-4 h-4 ${sendingReminders ? 'animate-pulse' : ''}`} />
                {sendingReminders ? 'Sending...' : 'Send Reminders'}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mb-4">
              Reminders are sent to invites older than 3 days that haven't been opened.
            </p>
            
            {invitedUsers.length === 0 ? (
              <p className="text-muted-foreground text-sm">No invitations sent yet.</p>
            ) : (
              <ul className="divide-y divide-border">
                {invitedUsers.map(invite => (
                  <li key={invite.id} className="py-3 flex flex-col gap-2">
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2">
                      <div className="flex flex-col">
                        <span className="font-semibold text-foreground">{getDisplayName(invite)}</span>
                        <span className="text-sm text-muted-foreground">{invite.email}</span>
                        {invite.company && (
                          <span className="text-xs text-muted-foreground">{invite.company}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs text-muted-foreground">
                          {new Date(invite.invited_at).toLocaleDateString()}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold flex items-center gap-1 ${
                          invite.status === 'completed' 
                            ? 'bg-accent/20 text-accent' 
                            : 'bg-accent/20 text-accent-foreground'
                        }`}>
                          {invite.status === 'completed' && <CheckCircle className="w-3 h-3" />}
                          {invite.status}
                        </span>
                        {invite.status === 'pending' && getEmailStatusBadge(invite.email_status)}
                        {invite.status === 'pending' && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleResendInvite(invite)}
                              disabled={actionLoading === invite.id}
                              className="h-7 px-2 text-xs"
                            >
                              <RefreshCw className={`w-3 h-3 mr-1 ${actionLoading === invite.id ? 'animate-spin' : ''}`} />
                              Resend
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleCancelInvite(invite)}
                              disabled={actionLoading === invite.id}
                              className="h-7 px-2 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
                            >
                              <X className="w-3 h-3 mr-1" />
                              Cancel
                            </Button>
                          </>
                        )}
                        {invite.status === 'completed' && invite.completed_at && (
                          <span className="text-xs text-accent">
                            Signed up {new Date(invite.completed_at).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-6 pt-4 border-t border-border">
              <h3 className="text-sm font-semibold text-foreground mb-2">Current Admin</h3>
              <div className="flex justify-between items-center text-sm">
                <span className="font-medium text-foreground">{user.email}</span>
                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-destructive/10 text-destructive">
                  Admin
                </span>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="companies">
          <div className="bg-card p-6 rounded-xl shadow-xl">
            <CompanyManager user={user} />
          </div>
        </TabsContent>

        <TabsContent value="activity">
          <div className="bg-card p-6 rounded-xl shadow-xl">
            <UserActivityViewer />
          </div>
        </TabsContent>

        <TabsContent value="admins">
          <div className="bg-card p-6 rounded-xl shadow-xl">
            <AdminManager currentUserId={user.id} />
          </div>
        </TabsContent>

        <TabsContent value="pricing">
          <PriceListManager />
        </TabsContent>

        <TabsContent value="labor">
          <div className="bg-card p-6 rounded-xl shadow-xl">
            <LaborAdjustmentsManager companyId={userCompanyId || null} />
          </div>
        </TabsContent>

        <TabsContent value="kronos">
          <div className="bg-card p-6 rounded-xl shadow-xl">
            <KronosPromptsManager />
          </div>
        </TabsContent>

        <TabsContent value="custom-trades">
          {userCompanyId ? (
            <CustomTradesManager companyId={userCompanyId} />
          ) : (
            <div className="bg-card p-6 rounded-xl shadow-xl">
              <p className="text-muted-foreground">Please create a company first to manage custom trades.</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="roof-templates">
          {userCompanyId ? (
            <div className="bg-card p-6 rounded-xl shadow-xl">
              <RoofTemplateManager companyId={userCompanyId} userId={user.id} />
            </div>
          ) : (
            <div className="bg-card p-6 rounded-xl shadow-xl">
              <p className="text-muted-foreground">Please create a company first to manage roof templates.</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="users">
          <div className="bg-card p-6 rounded-xl shadow-xl">
            <UserManager currentUserId={user.id} />
          </div>
        </TabsContent>

        <TabsContent value="billing">
          <div className="bg-card p-6 rounded-xl shadow-xl">
            <BillingManager />
          </div>
        </TabsContent>

        <TabsContent value="compliance">
          <ComplianceAuditViewer />
        </TabsContent>

        <TabsContent value="brochure-downloads">
          <div className="bg-card p-6 rounded-xl shadow-xl">
            <BrochureDownloadsViewer />
          </div>
        </TabsContent>

        <TabsContent value="xactimate-catalog">
          {userCompanyId ? (
            <div className="bg-card p-6 rounded-xl shadow-xl">
              <XactimateCatalogManager companyId={userCompanyId} userId={user.id} />
            </div>
          ) : (
            <div className="bg-card p-6 rounded-xl shadow-xl">
              <p className="text-muted-foreground">Please create a company first to view the Xactimate catalog.</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="app">
          <div className="bg-card p-6 rounded-xl shadow-xl space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-card-foreground mb-1">App Updates</h2>
              <p className="text-sm text-muted-foreground mb-4">
                If you're seeing stale content or blank fields, force a refresh to pull the latest version.
              </p>
              <Button
                variant="outline"
                className="flex items-center gap-2"
                onClick={() => {
                  // Unregister all service workers and clear caches, then reload
                  (async () => {
                    try {
                      if ('serviceWorker' in navigator) {
                        const registrations = await navigator.serviceWorker.getRegistrations();
                        await Promise.all(registrations.map(r => r.unregister()));
                      }
                      const cacheNames = await caches.keys();
                      await Promise.all(cacheNames.map(name => caches.delete(name)));
                      toast.success('Cache cleared — reloading now…');
                      setTimeout(() => window.location.reload(), 600);
                    } catch {
                      window.location.reload();
                    }
                  })();
                }}
              >
                <RefreshCw className="w-4 h-4" />
                Check for Updates
              </Button>
            </div>
          </div>
        </TabsContent>

        {isMasterAdmin && (
          <TabsContent value="module-access">
            <div className="bg-card p-6 rounded-xl shadow-xl">
              <ModuleAccessManager currentUserId={user.id} />
            </div>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
};