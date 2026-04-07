import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useJobs } from '@/hooks/useJobs';
import { useRetailProposals } from '@/hooks/useRetailProposals';
import { useSubscription } from '@/hooks/useSubscription';
import { supabase } from '@/integrations/supabase/client';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { OnboardingWizard } from '@/components/onboarding/OnboardingWizard';
import { SessionTimeoutWarning } from '@/components/auth/SessionTimeoutWarning';
import { DashboardTabs } from '@/components/dashboard/DashboardTabs';
import { JobEditor } from '@/components/job/JobEditor';
import { RetailProposalEditor } from '@/components/retail/RetailProposalEditor';
import { SupplementScopeUploader } from '@/components/supplement/SupplementScopeUploader';
import { SupplementEstimateEditor } from '@/components/supplement/SupplementEstimateEditor';
import { SettingsScreen } from '@/components/settings/SettingsScreen';
import { ProfileEditor } from '@/components/profile/ProfileEditor';
import { ClientsList } from '@/components/clients/ClientsList';
import { ClientProfile } from '@/components/clients/ClientProfile';
import { Navbar } from '@/components/layout/Navbar';
import { JobData, VIEWS, ViewType, DEFAULT_JOB_DATA, StructuredResult } from '@/lib/constants';
import { RetailProposal } from '@/types/retail';
import { SupplementEstimate } from '@/types/supplement';
import { Client } from '@/hooks/useClients';
import { useSupplementEstimates } from '@/hooks/useSupplementEstimates';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { toast } from 'sonner';
import { AnnouncementBanner } from '@/components/announcements/AnnouncementBanner';

const Index = () => {
  const {
    user,
    session,
    isLoading,
    isAdmin,
    signOut
  } = useAuth();
  const [view, setView] = useState<ViewType>(VIEWS.DASHBOARD);
  const [currentJobData, setCurrentJobData] = useState<JobData | null>(null);
  const [currentRetailProposal, setCurrentRetailProposal] = useState<RetailProposal | null>(null);
  const [currentSupplementEstimate, setCurrentSupplementEstimate] = useState<SupplementEstimate | null>(null);
  const [currentClient, setCurrentClient] = useState<Client | null>(null);
  const [profileName, setProfileName] = useState<string | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [userCompanyId, setUserCompanyId] = useState<string | null>(null);
  const { createNewJob } = useJobs(user?.id);
  const { createNewProposal } = useRetailProposals(user?.id);
  const { createFromParsedScope } = useSupplementEstimates(user?.id);
  const subscription = useSubscription();

  // Handle checkout return (?success=true or ?canceled=true) and auto-checkout from landing page (?plan=pro|pro_scopecoach)
  useEffect(() => {
    if (!user) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('success') === 'true') {
      toast.success('🎉 Subscription activated! Welcome aboard.', { duration: 6000 });
      subscription.refresh();
      window.history.replaceState({}, '', window.location.pathname);
    } else if (params.get('canceled') === 'true') {
      toast('Checkout canceled. No charges were made.', { duration: 4000 });
      window.history.replaceState({}, '', window.location.pathname);
    } else if (params.get('plan') === 'pro' || params.get('plan') === 'pro_scopecoach') {
      const plan = params.get('plan') as 'pro' | 'pro_scopecoach';
      window.history.replaceState({}, '', window.location.pathname);
      // Only auto-trigger if user is on free plan
      if (subscription.plan === 'free' && !subscription.loading) {
        subscription.upgrade(plan);
      }
    }
  }, [user, subscription.plan, subscription.loading]);

  useEffect(() => {
    const fetchProfile = async () => {
      if (!user) return;
      const { data, error } = await supabase
        .from('profiles')
        .select('first_name, last_name')
        .eq('id', user.id)
        .maybeSingle();

      if (error) {
        console.error('Error loading profile name:', error);
        setProfileName(null);
        return;
      }

      const fullName = [data?.first_name, data?.last_name].filter(Boolean).join(' ');
      setProfileName(fullName || null);
    };
    fetchProfile();
  }, [user, view]);

  // Check if onboarding should show (from database)
  useEffect(() => {
    if (!user) return;
    const checkOnboarding = async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('onboarding_dismissed')
        .eq('id', user.id)
        .maybeSingle();

      if (error) {
        console.error('Error loading onboarding state:', error);
        setShowOnboarding(false);
        return;
      }

      setShowOnboarding(Boolean(data && !data.onboarding_dismissed));
    };
    checkOnboarding();
  }, [user]);

  const handleOnboardingClose = () => {
    setShowOnboarding(false);
  };

  const handleOnboardingDismissPermanently = async () => {
    if (user) {
      await supabase
        .from('profiles')
        .update({ onboarding_dismissed: true })
        .eq('id', user.id);
    }
    setShowOnboarding(false);
  };

  // Fetch user's company
  useEffect(() => {
    const fetchCompany = async () => {
      if (!user) return;
      const { data, error } = await supabase
        .from('user_companies')
        .select('company_id')
        .eq('user_id', user.id)
        .limit(1)
        .maybeSingle();

      if (error) {
        console.error('Error loading company membership:', error);
        setUserCompanyId(null);
        return;
      }

      setUserCompanyId(data?.company_id ?? null);
    };
    fetchCompany();
  }, [user]);

  if (isLoading) {
    return <LoadingSpinner size="xl" text="Loading..." fullScreen />;
  }

  if (!user) {
    return <AuthScreen onAuthSuccess={() => setView(VIEWS.DASHBOARD)} />;
  }

  const handleOpenJob = (job: JobData) => {
    setCurrentJobData(job);
    setView(VIEWS.JOB_EDITOR);
  };

  const handleNewJob = () => {
    const newJob = createNewJob();
    setCurrentJobData(newJob);
    setView(VIEWS.JOB_EDITOR);
  };

  const handleOpenRetailProposal = (proposal: RetailProposal) => {
    setCurrentRetailProposal(proposal);
    setView(VIEWS.RETAIL_EDITOR);
  };

  const handleNewRetailProposal = () => {
    const newProposal = createNewProposal();
    setCurrentRetailProposal(newProposal);
    setView(VIEWS.RETAIL_EDITOR);
  };

  const handleUploadInsuranceScope = () => {
    setView(VIEWS.SUPPLEMENT_SCOPE);
  };

  const handleScopeParsed = (result: StructuredResult, rawText: string, title: string, clientId?: string) => {
    if (!user) return;
    const newEstimate = createFromParsedScope(user.id, userCompanyId, result, rawText, title, clientId);
    setCurrentSupplementEstimate(newEstimate);
    setView(VIEWS.SUPPLEMENT_EDITOR);
  };

  const handleSignOut = async () => {
    await signOut();
    setView(VIEWS.LOGIN);
    setCurrentJobData(null);
  };

  const handleReplayOnboarding = () => {
    setShowOnboarding(true);
  };

  const renderContent = () => {
    switch (view) {
      case VIEWS.DASHBOARD:
        return (
           <DashboardTabs 
            isAdmin={isAdmin}
            user={user} 
            onOpenJob={handleOpenJob} 
            onNewJob={handleNewJob}
            onOpenRetailProposal={handleOpenRetailProposal}
            onNewRetailProposal={handleNewRetailProposal}
            onUploadInsuranceScope={handleUploadInsuranceScope}
            onReplayOnboarding={handleReplayOnboarding}
            subscription={subscription}
          />
        );
      case VIEWS.JOB_EDITOR:
        const jobToUse = currentJobData || {
          ...DEFAULT_JOB_DATA,
          id: crypto.randomUUID(),
          userId: user.id
        };
        return (
          <JobEditor 
            user={user} 
            jobData={jobToUse} 
            setJobData={setCurrentJobData} 
            onBack={() => setView(VIEWS.DASHBOARD)} 
          />
        );
      case VIEWS.RETAIL_EDITOR:
        if (currentRetailProposal) {
          return (
            <RetailProposalEditor 
              user={user} 
              proposal={currentRetailProposal} 
              onBack={() => {
                setCurrentRetailProposal(null);
                setView(VIEWS.DASHBOARD);
              }} 
            />
          );
        }
        return (
           <DashboardTabs 
            isAdmin={isAdmin}
            user={user} 
            onOpenJob={handleOpenJob} 
            onNewJob={handleNewJob} 
            onOpenRetailProposal={handleOpenRetailProposal} 
            onNewRetailProposal={handleNewRetailProposal}
            onUploadInsuranceScope={handleUploadInsuranceScope}
            onReplayOnboarding={handleReplayOnboarding}
            subscription={subscription}
          />
        );
      case VIEWS.SUPPLEMENT_SCOPE:
        return (
          <SupplementScopeUploader
            user={user}
            companyId={userCompanyId}
            onBack={() => setView(VIEWS.DASHBOARD)}
            onScopeParsed={handleScopeParsed}
          />
        );
      case VIEWS.SUPPLEMENT_EDITOR:
        if (currentSupplementEstimate) {
          return (
            <SupplementEstimateEditor
              user={user}
              estimate={currentSupplementEstimate}
              onBack={() => {
                setCurrentSupplementEstimate(null);
                setView(VIEWS.DASHBOARD);
              }}
            />
          );
        }
        return (
           <DashboardTabs 
            isAdmin={isAdmin}
            user={user} 
            onOpenJob={handleOpenJob} 
            onNewJob={handleNewJob} 
            onOpenRetailProposal={handleOpenRetailProposal} 
            onNewRetailProposal={handleNewRetailProposal}
            onUploadInsuranceScope={handleUploadInsuranceScope}
            onReplayOnboarding={handleReplayOnboarding}
            subscription={subscription}
          />
        );
      case VIEWS.PROFILE:
        return <ProfileEditor user={user} onBack={() => setView(VIEWS.DASHBOARD)} />;
      case VIEWS.CLIENTS:
        return (
          <ClientsList
            user={user}
            companyId={userCompanyId}
            onSelectClient={(client) => {
              setCurrentClient(client);
              setView(VIEWS.CLIENT_PROFILE);
            }}
          />
        );
      case VIEWS.CLIENT_PROFILE:
        if (currentClient) {
          return (
            <ClientProfile
              user={user}
              client={currentClient}
              companyId={userCompanyId}
              onBack={() => {
                setCurrentClient(null);
                setView(VIEWS.CLIENTS);
              }}
            />
          );
        }
        return (
          <ClientsList
            user={user}
            companyId={userCompanyId}
            onSelectClient={(client) => {
              setCurrentClient(client);
              setView(VIEWS.CLIENT_PROFILE);
            }}
          />
        );
      case VIEWS.SETTINGS:
        if (isAdmin) {
          return <SettingsScreen user={user} onBack={() => setView(VIEWS.DASHBOARD)} />;
        }
        return (
          <div className="p-8 text-destructive text-center">
            Access Denied. Only Admin users can access settings.
          </div>
        );
      default:
        return (
           <DashboardTabs 
            isAdmin={isAdmin}
            user={user} 
            onOpenJob={handleOpenJob} 
            onNewJob={handleNewJob} 
            onOpenRetailProposal={handleOpenRetailProposal} 
            onNewRetailProposal={handleNewRetailProposal}
            onUploadInsuranceScope={handleUploadInsuranceScope}
            onReplayOnboarding={handleReplayOnboarding}
            subscription={subscription}
          />
        );
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <SessionTimeoutWarning session={session} />
      <OnboardingWizard
        open={showOnboarding}
        onClose={handleOnboardingClose}
        onDismissPermanently={handleOnboardingDismissPermanently}
        userName={profileName}
      />
      <AnnouncementBanner />
      <Navbar 
        user={user} 
        isAdmin={isAdmin} 
        currentView={view} 
        onViewChange={setView} 
        onSignOut={handleSignOut} 
        displayName={profileName} 
      />
      <main className="flex-grow w-full min-h-0 overflow-y-auto overflow-x-hidden">
        {renderContent()}
      </main>
      {/* Legal Disclaimer Footer */}
      <footer className="bg-[#0A1628] border-t border-white/10 py-3 px-4 text-center text-xs text-white/40">
        This platform is an independent tool and does not provide legal or coverage advice. Always verify numbers against carrier documentation.
      </footer>
    </div>
  );
};

export default Index;