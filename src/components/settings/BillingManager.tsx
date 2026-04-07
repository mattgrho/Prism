import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { CreditCard, ExternalLink, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { useSubscription } from '@/hooks/useSubscription';

export const BillingManager = () => {
  const { plan, loading: subLoading } = useSubscription();
  const [portalLoading, setPortalLoading] = useState(false);

  const handleOpenPortal = async () => {
    try {
      setPortalLoading(true);
      const { data, error } = await supabase.functions.invoke('create-billing-portal');

      if (error) throw new Error(error.message);
      if (!data?.url) throw new Error('Portal URL was not returned');

      window.location.assign(data.url);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to open billing portal';
      console.error('Billing portal error:', message);
      toast.error(message);
    } finally {
      setPortalLoading(false);
    }
  };

  const planLabels: Record<string, string> = {
    free: 'Free',
    pro: 'Prism Pro',
    pro_scopecoach: 'Prism Pro + Kratos GPT',
  };

  const isFree = plan === 'free';

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-2">
        <CreditCard className="w-6 h-6 text-primary" />
        <h2 className="text-xl font-display font-semibold text-foreground">Billing & Subscription</h2>
      </div>

      <div className="rounded-lg border border-border p-5 bg-muted/30">
        <p className="text-sm text-muted-foreground mb-1">Current Plan</p>
        <p className="text-lg font-bold text-foreground flex items-center gap-2">
          {subLoading ? 'Loading...' : planLabels[plan] || plan}
          {!isFree && <Zap className="w-4 h-4 text-primary" />}
        </p>
      </div>

      {isFree ? (
        <p className="text-sm text-muted-foreground">
          You're on the free plan. Upgrade from the Axiom or Kratos GPT tabs to unlock premium features.
        </p>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Manage your subscription, update payment methods, view invoices, or cancel your plan.
          </p>
          <Button
            variant="gold"
            onClick={handleOpenPortal}
            disabled={portalLoading}
            className="flex items-center gap-2"
          >
            <ExternalLink className="w-4 h-4" />
            {portalLoading ? 'Opening...' : 'Manage Billing'}
          </Button>
        </div>
      )}
    </div>
  );
};
