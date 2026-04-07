import { useState } from 'react';
import { User } from '@supabase/supabase-js';
import { motion } from 'framer-motion';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { FileSearch, Receipt, GraduationCap, Zap, Lock, Check, Flame, X, Info, Brain, BookOpen } from 'lucide-react';
import { InsuranceDashboard } from './InsuranceDashboard';
import { RetailDashboard } from './RetailDashboard';
import { KronosDashboard } from '@/components/kronos/KronosDashboard';
import { KronosIcon } from '@/components/kronos/KronosIcon'; // kept for backward compat
import { AtlantisDashboard } from '@/components/atlantis/AtlantisDashboard';
import { LearningCenter } from '@/components/learning/LearningCenter';
import { Plan, BetaAccess } from '@/hooks/useSubscription';
import { JobData } from '@/lib/constants';
import { RetailProposal } from '@/types/retail';

interface DashboardTabsProps {
  user: User;
  isAdmin?: boolean;
  onOpenJob: (job: JobData) => void;
  onNewJob: () => void;
  onOpenRetailProposal: (proposal: RetailProposal) => void;
  onNewRetailProposal: () => void;
  onUploadInsuranceScope?: () => void;
  onReplayOnboarding?: () => void;
  subscription: {
    plan: Plan;
    loading: boolean;
    checkoutLoading: boolean;
    upgrade: (tier: 'pro' | 'pro_scopecoach') => void;
    betaAccess: BetaAccess;
    hasExtracta: boolean;
    hasAxiom: boolean;
    hasKratosGpt: boolean;
    hasPrometheus: boolean;
  };
}

const LockedTabContent = ({
  title,
  description,
  features,
  price,
  tier,
  upgrade,
  loading,
}: {
  title: string;
  description: string;
  features: string[];
  price: string;
  tier: 'pro' | 'pro_scopecoach';
  upgrade: (tier: 'pro' | 'pro_scopecoach') => void;
  loading: boolean;
}) => (
  <div className="flex-1 flex items-center justify-center p-4">
    <div className="max-w-md w-full rounded-xl border border-border bg-card p-6 sm:p-8 text-center shadow-lg">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
        <Lock className="h-7 w-7 text-primary" />
      </div>
      <h2 className="text-xl font-bold text-foreground mb-2">{title}</h2>
      <p className="text-sm text-muted-foreground mb-6">{description}</p>

      <ul className="text-left space-y-2 mb-6">
        {features.map((f) => (
          <li key={f} className="flex items-start gap-2 text-sm text-foreground">
            <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <span>{f}</span>
          </li>
        ))}
      </ul>

      <div className="mb-1">
        <span className="text-2xl font-bold text-foreground">{price}</span>
        <span className="text-sm text-muted-foreground">/month</span>
      </div>
      <p className="text-xs text-muted-foreground mb-4">after 7-day free trial</p>

      <Button
        variant="gold"
        className="w-full mb-3"
        onClick={() => upgrade(tier)}
        disabled={loading}
      >
        <Zap className="w-4 h-4 mr-2" />
        {loading ? 'Opening Checkout...' : 'Start 7-Day Free Trial'}
      </Button>

      <p className="text-[10px] text-muted-foreground leading-snug">
        By starting your free trial, you agree to our{' '}
        <a href="/terms#terms" target="_blank" rel="noopener noreferrer" className="underline text-primary hover:text-primary/80">
          Terms of Service
        </a>{' '}
        and{' '}
        <a href="/terms#privacy" target="_blank" rel="noopener noreferrer" className="underline text-primary hover:text-primary/80">
          Privacy Policy
        </a>
        , and to provide a valid payment method. You will not be charged during the 7-day trial period. 
        After the trial ends, your subscription will automatically renew at {price}/month unless you 
        cancel before the trial period ends. You may cancel at any time from your billing settings. 
        No refunds for partial billing periods.
      </p>
    </div>
  </div>
);

const BetaBanner = ({ betaAccess }: { betaAccess: BetaAccess }) => {
  const [dismissed, setDismissed] = useState(false);

  if (!betaAccess.is_beta || dismissed) return null;

  const expiresDate = betaAccess.expires_at
    ? new Date(betaAccess.expires_at).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : null;

  return (
    <div className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-primary/30 bg-primary/5 px-4 py-2.5 text-sm">
      <div className="flex items-center gap-2 text-foreground">
        <Info className="w-4 h-4 text-primary shrink-0" />
        <span>
          <strong>Beta Access</strong>
          {expiresDate && <> — Expires {expiresDate}</>}. Thanks for testing Prism.
        </span>
      </div>
      <button onClick={() => setDismissed(true)} className="text-muted-foreground hover:text-foreground shrink-0">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

export const DashboardTabs = ({
  user,
  isAdmin = false,
  onOpenJob,
  onNewJob,
  onOpenRetailProposal,
  onNewRetailProposal,
  onUploadInsuranceScope,
  onReplayOnboarding,
  subscription,
}: DashboardTabsProps) => {
  const [activeTab, setActiveTab] = useState<string>('insurance');
  const {
    plan,
    loading: subLoading,
    checkoutLoading,
    upgrade,
    betaAccess,
    hasAxiom,
    hasKratosGpt,
    hasPrometheus,
  } = subscription;

  const retailLocked = !hasAxiom;
  const kronosLocked = !hasKratosGpt;
  const atlantisLocked = !hasPrometheus;
  const upgradeLoading = subLoading || checkoutLoading;

  return (
    <motion.div
      className="p-3 sm:p-4 md:p-8 w-full h-full flex flex-col bg-[#0D1520] overflow-x-hidden dark"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      <BetaBanner betaAccess={betaAccess} />
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full h-full flex flex-col">
        <TabsList className="grid w-full max-w-full sm:max-w-4xl grid-cols-5 mb-4 sm:mb-6 bg-[#0A1628]/95 border border-white/10 rounded-lg p-1">
          <TabsTrigger 
            value="insurance" 
            className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm rounded-md text-white/60 data-[state=active]:bg-[#3B82F6] data-[state=active]:text-white data-[state=active]:font-bold data-[state=active]:shadow-[0_0_12px_rgba(59,130,246,0.3)] px-1 sm:px-3 transition-all"
          >
            <FileSearch className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="truncate sm:hidden">Extra...</span>
            <span className="truncate hidden sm:inline">Extracta</span>
          </TabsTrigger>
          <TabsTrigger 
            value="retail" 
            className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm rounded-md text-white/60 data-[state=active]:bg-[#F97316] data-[state=active]:text-white data-[state=active]:font-bold data-[state=active]:shadow-[0_0_12px_rgba(249,115,22,0.3)] px-1 sm:px-3 transition-all"
          >
            <Receipt className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="truncate">Axiom</span>
            {retailLocked && <Lock className="w-3 h-3 text-white/30" />}
          </TabsTrigger>
          <TabsTrigger 
            value="kronos" 
            className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm rounded-md text-white/60 data-[state=active]:bg-[#10B981] data-[state=active]:text-white data-[state=active]:font-bold data-[state=active]:shadow-[0_0_12px_rgba(16,185,129,0.3)] px-1 sm:px-3 transition-all"
          >
            <Brain className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="truncate sm:hidden">Krato...</span>
            <span className="truncate hidden sm:inline">Kratos GPT</span>
            {kronosLocked && <Lock className="w-3 h-3 text-white/30" />}
          </TabsTrigger>
          <TabsTrigger 
            value="atlantis" 
            className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm rounded-md text-white/60 data-[state=active]:bg-[#8B5CF6] data-[state=active]:text-white data-[state=active]:font-bold data-[state=active]:shadow-[0_0_12px_rgba(139,92,246,0.3)] px-1 sm:px-3 transition-all"
          >
            <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="truncate sm:hidden">Prom...</span>
            <span className="truncate hidden sm:inline">Prometheus</span>
            {atlantisLocked && <Lock className="w-3 h-3 text-white/30" />}
          </TabsTrigger>
          <TabsTrigger 
            value="learning" 
            className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm rounded-md text-white/60 data-[state=active]:bg-[#EF4444] data-[state=active]:text-white data-[state=active]:font-bold data-[state=active]:shadow-[0_0_12px_rgba(239,68,68,0.3)] px-1 sm:px-3 transition-all"
          >
            <GraduationCap className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="truncate">Arcane</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="insurance" className="flex-1 mt-0 theme-cipher">
          <InsuranceDashboard
            user={user}
            onOpenJob={onOpenJob}
            onNewJob={onNewJob}
          />
        </TabsContent>

        <TabsContent value="retail" className="flex-1 mt-0">
          {retailLocked ? (
            <LockedTabContent
              title="Unlock Axiom"
              description="Create retail proposals, manage price lists, and generate professional PDFs."
              features={[
                'Unlimited retail proposals',
                'Custom price lists & templates',
                'EagleView integration',
                'Professional PDF exports',
              ]}
              price="$69"
              tier="pro"
              upgrade={upgrade}
              loading={upgradeLoading}
            />
          ) : (
            <RetailDashboard
              user={user}
              onOpenProposal={onOpenRetailProposal}
              onNewProposal={onNewRetailProposal}
              onUploadInsuranceScope={onUploadInsuranceScope}
            />
          )}
        </TabsContent>

        <TabsContent value="kronos" className="flex-1 mt-0 theme-prism">
          {kronosLocked ? (
            <LockedTabContent
              title="Unlock Kratos GPT"
              description="AI-powered adjuster simulator trained on carrier guidelines and Xactimate best practices."
              features={[
                'Everything in Pro',
                'AI scope review by carrier',
                'Line-item recommendations',
                'Supplement strategy coaching',
              ]}
              price="$119"
              tier="pro_scopecoach"
              upgrade={upgrade}
              loading={upgradeLoading}
            />
          ) : (
            <KronosDashboard user={user} />
          )}
        </TabsContent>

        <TabsContent value="atlantis" className="flex-1 mt-0">
          {atlantisLocked ? (
            <LockedTabContent
              title="Unlock Prometheus"
              description="Autonomous AI supplement agent that reads carrier estimates and generates submission-ready supplement packages."
              features={[
                'Everything in Prism Pro + Kratos GPT',
                'Automated gap analysis',
                'AI-generated justification language',
                'Carrier-specific strategy notes',
              ]}
              price="$119"
              tier="pro_scopecoach"
              upgrade={upgrade}
              loading={upgradeLoading}
            />
          ) : (
            <AtlantisDashboard user={user} isAdmin={isAdmin} />
          )}
        </TabsContent>

        <TabsContent value="learning" className="flex-1 mt-0">
          <LearningCenter userId={user.id} onReplayOnboarding={onReplayOnboarding} />
        </TabsContent>
      </Tabs>
    </motion.div>
  );
};
