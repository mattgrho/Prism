import { useState, useEffect } from 'react';
import { User } from '@supabase/supabase-js';
import { KronosMode } from '@/types/kronos';
import { KronosCarrierSelector } from './KronosCarrierSelector';
import { KronosModeSelector } from './KronosModeSelector';
import { KronosChat } from './KronosChat';
import { KronosIcon } from './KronosIcon';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Zap, Shield, Brain, History, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { getCarrierById } from '@/lib/insuranceCarriers';
import { CrmClientPrompt } from '@/components/shared/CrmClientPrompt';

interface KronosDashboardProps {
  user: User;
}

interface KronosSession {
  id: string;
  carrier: string;
  mode: string;
  created_at: string;
  job_id?: string | null;
}

export const KronosDashboard = ({ user }: KronosDashboardProps) => {
  const [selectedCarrierId, setSelectedCarrierId] = useState<string>('');
  const [selectedMode, setSelectedMode] = useState<KronosMode>('adjuster');
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [isCreatingSession, setIsCreatingSession] = useState(false);
  const [recentSessions, setRecentSessions] = useState<KronosSession[]>([]);
  const [isLoadingSessions, setIsLoadingSessions] = useState(true);
  const [showCrmPrompt, setShowCrmPrompt] = useState(false);
  const [newSessionId, setNewSessionId] = useState<string | null>(null);
  const { toast } = useToast();

  // Load recent sessions on mount
  useEffect(() => {
    const loadRecentSessions = async () => {
      try {
        const { data, error } = await supabase
          .from('kronos_sessions')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(5);

        if (error) throw error;
        setRecentSessions(data || []);
      } catch (error) {
        console.error('Error loading sessions:', error);
      } finally {
        setIsLoadingSessions(false);
      }
    };

    loadRecentSessions();
  }, [user.id]);

  const handleStartSession = async () => {
    if (!selectedCarrierId) return;
    
    setIsCreatingSession(true);
    
    try {
      // Create a new session in the database
      const { data, error } = await supabase
        .from('kronos_sessions')
        .insert({
          user_id: user.id,
          carrier: selectedCarrierId,
          mode: selectedMode
        })
        .select()
        .single();

      if (error) throw error;

      setActiveSessionId(data.id);
      setIsSessionActive(true);
      
      // Add to recent sessions
      setRecentSessions(prev => [data, ...prev.slice(0, 4)]);

      // Prompt CRM client creation since sessions start without a client
      setNewSessionId(data.id);
      setShowCrmPrompt(true);
    } catch (error) {
      console.error('Error creating session:', error);
      toast({
        title: "Error",
        description: "Failed to create session. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsCreatingSession(false);
    }
  };

  const handleResumeSession = async (session: KronosSession) => {
    setSelectedCarrierId(session.carrier);
    setSelectedMode(session.mode as KronosMode);
    setActiveSessionId(session.id);
    setIsSessionActive(true);
  };

  const handleBackToSetup = () => {
    setIsSessionActive(false);
    setActiveSessionId(null);
  };

  const handleSwitchSession = (session: KronosSession) => {
    setSelectedCarrierId(session.carrier);
    setSelectedMode(session.mode as KronosMode);
    setActiveSessionId(session.id);
    // Update recent sessions to include this one at the top if not already
    setRecentSessions(prev => {
      const exists = prev.find(s => s.id === session.id);
      if (exists) return prev;
      return [session, ...prev.slice(0, 4)];
    });
  };

  if (isSessionActive && activeSessionId) {
    const activeSession = recentSessions.find(s => s.id === activeSessionId);
    const carrierName = getCarrierById(selectedCarrierId)?.name || selectedCarrierId;
    return (
      <>
        <div className="h-full">
          <KronosChat
            carrierId={selectedCarrierId}
            initialMode={selectedMode}
            sessionId={activeSessionId}
            onBack={handleBackToSetup}
            linkedJobId={activeSession?.job_id}
            userId={user.id}
            onSwitchSession={handleSwitchSession}
          />
        </div>
        <CrmClientPrompt
          open={showCrmPrompt}
          onOpenChange={setShowCrmPrompt}
          userId={user.id}
          companyId={null}
          prefillData={{
            insuranceCarrier: carrierName,
          }}
          onClientCreated={async (clientId) => {
            if (newSessionId) {
              await supabase
                .from('kronos_sessions')
                .update({ client_id: clientId } as never)
                .eq('id', newSessionId);
            }
          }}
          onSkip={() => setShowCrmPrompt(false)}
          moduleName="Kratos GPT"
        />
      </>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/20 mb-4">
          <KronosIcon size="lg" className="text-primary" />
        </div>
        <h1 className="text-3xl font-bold text-foreground mb-2 font-display">Kratos GPT</h1>
        <p className="text-muted-foreground max-w-lg mx-auto">
          Select your carrier. Simulate exactly how their adjuster will evaluate your claim before you submit.
        </p>
      </div>

      {/* Features overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <Card className="bg-card border-border">
          <CardContent className="p-4 flex items-start gap-3">
            <div className="p-2 rounded-lg bg-primary/20">
              <Shield className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground text-sm">Adjuster Mode</h3>
              <p className="text-xs text-muted-foreground">Simulate adjuster responses to your supplements</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-4 flex items-start gap-3">
            <div className="p-2 rounded-lg bg-primary/20">
              <Brain className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground text-sm">Consultant Mode</h3>
              <p className="text-xs text-muted-foreground">Get strategic advice on your next move</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-4 flex items-start gap-3">
            <div className="p-2 rounded-lg bg-primary/20">
              <Zap className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground text-sm">Coverage Mode</h3>
              <p className="text-xs text-muted-foreground">Analyze damage photos for coverage determination</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Sessions */}
      {!isLoadingSessions && recentSessions.length > 0 && (
        <Card className="bg-card border-border mb-6">
          <CardHeader className="pb-3">
            <CardTitle className="text-foreground text-lg flex items-center gap-2">
              <History className="w-5 h-5 text-primary" />
              Recent Sessions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {recentSessions.map((session) => {
                const carrier = getCarrierById(session.carrier);
                return (
                  <button
                    key={session.id}
                    onClick={() => handleResumeSession(session)}
                    className="w-full flex items-center justify-between p-3 bg-background border border-border rounded-lg hover:border-primary/50 transition-colors text-left"
                  >
                    <div>
                      <p className="text-sm text-foreground font-medium">{carrier?.name || session.carrier}</p>
                      <p className="text-xs text-muted-foreground capitalize">{session.mode} Mode</p>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {new Date(session.created_at).toLocaleDateString()}
                    </span>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Setup card */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-foreground">Start New Session</CardTitle>
          <CardDescription className="text-muted-foreground">
            Select an insurance carrier and mode to begin your Prism session.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Carrier selector */}
          <KronosCarrierSelector
            selectedCarrierId={selectedCarrierId}
            onCarrierChange={setSelectedCarrierId}
          />

          {/* Mode selector */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">
              Select Mode
            </label>
            <KronosModeSelector
              selectedMode={selectedMode}
              onModeChange={setSelectedMode}
            />
          </div>

          {/* Start button */}
          <Button
            onClick={handleStartSession}
            disabled={!selectedCarrierId || isCreatingSession}
            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold py-6 text-lg"
          >
            {isCreatingSession ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Creating Session...
              </>
            ) : (
              <>
                <Zap className="w-5 h-5 mr-2" />
                Activate Kratos GPT
              </>
            )}
          </Button>

          {!selectedCarrierId && (
            <p className="text-xs text-center text-muted-foreground">
              Please select an insurance carrier to continue
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
