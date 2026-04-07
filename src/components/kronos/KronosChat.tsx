import { useState, useRef, useEffect } from 'react';
import { KronosMessage, KronosMode, KronosAttachment, KRONOS_MODE_INFO } from '@/types/kronos';
import { KronosChatMessage } from './KronosChatMessage';
import { KronosChatInput } from './KronosChatInput';
import { KronosIcon } from './KronosIcon';
import { KronosHistorySidebar } from './KronosHistorySidebar';
import { Button } from '@/components/ui/button';
import { ArrowLeft, MoreVertical, Shield, Brain, Camera, Link2, Check, PanelLeftClose, PanelLeft } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { getCarrierById } from '@/lib/insuranceCarriers';
import { ScrollArea } from '@/components/ui/scroll-area';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
} from '@/components/ui/dropdown-menu';
import { JobData } from '@/lib/constants';

interface KronosSession {
  id: string;
  carrier: string;
  mode: string;
  created_at: string;
  job_id?: string | null;
}

interface KronosChatProps {
  carrierId: string;
  initialMode: KronosMode;
  sessionId: string;
  onBack: () => void;
  linkedJobId?: string | null;
  userId: string;
  onSwitchSession?: (session: KronosSession) => void;
  state?: string;
}

const modeIcons: Record<KronosMode, typeof Shield> = {
  adjuster: Shield,
  consultant: Brain,
  coverage: Camera,
};

export const KronosChat = ({ carrierId, initialMode, sessionId, onBack, linkedJobId, userId, onSwitchSession, state = 'TX' }: KronosChatProps) => {
  const [messages, setMessages] = useState<KronosMessage[]>([]);
  const [mode, setMode] = useState<KronosMode>(initialMode);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [userJobs, setUserJobs] = useState<JobData[]>([]);
  const [currentJobId, setCurrentJobId] = useState<string | null>(linkedJobId || null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [currentCarrierId, setCurrentCarrierId] = useState(carrierId);
  const [currentSessionId, setCurrentSessionId] = useState(sessionId);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  
  const carrier = getCarrierById(currentCarrierId);
  const CurrentModeIcon = modeIcons[mode];

  // Load existing messages for this session
  useEffect(() => {
    const loadMessages = async () => {
      setIsLoadingHistory(true);
      try {
        const { data, error } = await supabase
          .from('kronos_messages')
          .select('*')
          .eq('session_id', currentSessionId)
          .order('created_at', { ascending: true });

        if (error) throw error;

        if (data && data.length > 0) {
          const loadedMessages: KronosMessage[] = data.map(msg => ({
            id: msg.id,
            role: msg.role as 'user' | 'assistant',
            content: msg.content,
            timestamp: new Date(msg.created_at),
            attachments: (msg.attachments as unknown as KronosAttachment[]) || []
          }));
          setMessages(loadedMessages);
        } else {
          setMessages([]);
        }
      } catch (error) {
        console.error('Error loading messages:', error);
        toast({
          title: "Warning",
          description: "Could not load previous messages.",
          variant: "destructive"
        });
      } finally {
        setIsLoadingHistory(false);
      }
    };

    loadMessages();
  }, [currentSessionId, toast]);

  // Load user's projects for linking
  useEffect(() => {
    const loadJobs = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data, error } = await supabase
          .from('jobs')
          .select('*')
          .eq('user_id', user.id)
          .order('last_saved', { ascending: false })
          .limit(20);

        if (error) throw error;
        
        // Map to JobData format
        const jobs: JobData[] = (data || []).map(j => ({
          id: j.id,
          title: j.title,
          rawInput: j.raw_input,
          structuredResult: j.structured_result as any,
          tradeInclusionStatus: j.trade_inclusion_status as any,
          lastSaved: j.last_saved,
          userId: j.user_id,
          savedPdfPath: j.saved_pdf_path || undefined,
        }));
        
        setUserJobs(jobs);
      } catch (error) {
        console.error('Error loading jobs:', error);
      }
    };

    loadJobs();
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const saveMessage = async (message: KronosMessage) => {
    try {
      const attachmentsForStorage = message.attachments?.map(a => ({
        id: a.id,
        type: a.type,
        name: a.name,
        hasExtractedText: !!a.extractedText
      })) || [];

      await supabase
        .from('kronos_messages')
        .insert({
          id: message.id,
          session_id: currentSessionId,
          role: message.role,
          content: message.content,
          attachments: attachmentsForStorage
        });
    } catch (error) {
      console.error('Error saving message:', error);
    }
  };

  const handleSendMessage = async (content: string, attachments: KronosAttachment[]) => {
    const userMessage: KronosMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content,
      timestamp: new Date(),
      attachments
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    await saveMessage(userMessage);

    try {
      const messageHistory = [...messages, userMessage].map(msg => ({
        role: msg.role,
        content: msg.content,
        attachments: msg.attachments?.map(a => ({
          type: a.type,
          name: a.name,
          base64: a.base64,
          extractedText: a.extractedText
        }))
      }));

      const { data, error } = await supabase.functions.invoke('prism-chat', {
        body: {
          messages: messageHistory,
          mode,
          carrierId: currentCarrierId,
          carrierName: carrier?.name || 'Unknown Carrier',
          sessionId: currentSessionId,
          state
        }
      });

      if (error) throw error;

      const assistantMessage: KronosMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: data.response,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, assistantMessage]);
      await saveMessage(assistantMessage);
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        title: "Error",
        description: "Failed to get response. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleModeChange = (newMode: KronosMode) => {
    setMode(newMode);
    if (messages.length > 0) {
      const modeChangeMessage: KronosMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: `Mode switched to ${KRONOS_MODE_INFO[newMode].label}. ${KRONOS_MODE_INFO[newMode].description}`,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, modeChangeMessage]);
      saveMessage(modeChangeMessage);
    }
    toast({
      title: "Mode Changed",
      description: `Switched to ${KRONOS_MODE_INFO[newMode].label}`,
    });
  };

  const handleLinkProject = async (jobId: string) => {
    try {
      const { error } = await supabase
        .from('kronos_sessions')
        .update({ job_id: jobId })
        .eq('id', currentSessionId);

      if (error) throw error;

      setCurrentJobId(jobId);
      const linkedJob = userJobs.find(j => j.id === jobId);
      toast({
        title: "Project Linked",
        description: `This chat is now linked to "${linkedJob?.title || 'project'}"`,
      });
    } catch (error) {
      console.error('Error linking project:', error);
      toast({
        title: "Error",
        description: "Failed to link project.",
        variant: "destructive"
      });
    }
  };

  const handleSelectSession = (session: KronosSession) => {
    setCurrentSessionId(session.id);
    setCurrentCarrierId(session.carrier);
    setMode(session.mode as KronosMode);
    setCurrentJobId(session.job_id || null);
    if (onSwitchSession) {
      onSwitchSession(session);
    }
  };

  const linkedJob = userJobs.find(j => j.id === currentJobId);

  if (isLoadingHistory) {
    return (
      <div className="flex h-full bg-background">
        {/* Sidebar */}
        <KronosHistorySidebar
          userId={userId}
          currentSessionId={currentSessionId}
          onSelectSession={handleSelectSession}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        />
        <div className="flex-1 flex flex-col items-center justify-center">
          <LoadingSpinner size="lg" />
          <p className="text-muted-foreground mt-4">Loading conversation...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full bg-background">
      {/* Sidebar - Hidden on mobile */}
      <div className="hidden md:block">
        <KronosHistorySidebar
          userId={userId}
          currentSessionId={currentSessionId}
          onSelectSession={handleSelectSession}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        />
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Minimal Header */}
        <div className="border-b border-border px-4 py-3 bg-card flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={onBack}
            className="text-muted-foreground hover:text-foreground hover:bg-secondary h-9 w-9"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          
          <div className="flex items-center gap-2">
            <KronosIcon size="md" className="text-primary" />
            <div>
              <h2 className="text-sm font-bold text-foreground">Kratos GPT</h2>
              <p className="text-xs text-muted-foreground">{carrier?.name}</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Current Mode Badge */}
          <button 
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/30 text-primary text-xs hover:bg-primary/20 transition-colors"
          >
            <CurrentModeIcon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{KRONOS_MODE_INFO[mode].label.replace(' Mode', '')}</span>
          </button>

          {/* Linked Project Badge */}
          {linkedJob && (
            <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary border border-border text-foreground text-xs">
              <Link2 className="w-3.5 h-3.5" />
              <span className="max-w-[120px] truncate">{linkedJob.title}</span>
            </div>
          )}

          {/* Options Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="text-muted-foreground hover:text-foreground hover:bg-secondary h-9 w-9"
              >
                <MoreVertical className="w-5 h-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 bg-popover border-border">
              <DropdownMenuLabel className="text-muted-foreground">Options</DropdownMenuLabel>
              <DropdownMenuSeparator className="bg-border" />
              
              {/* Mode Selection */}
              <DropdownMenuSub>
                <DropdownMenuSubTrigger className="text-foreground hover:bg-secondary">
                  <CurrentModeIcon className="w-4 h-4 mr-2 text-primary" />
                  Change Mode
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent className="bg-popover border-border">
                  {(Object.keys(KRONOS_MODE_INFO) as KronosMode[]).map((modeKey) => {
                    const ModeIcon = modeIcons[modeKey];
                    const isActive = mode === modeKey;
                    return (
                      <DropdownMenuItem
                        key={modeKey}
                        onClick={() => handleModeChange(modeKey)}
                        className={`text-foreground hover:bg-secondary ${isActive ? 'bg-primary/10' : ''}`}
                      >
                        <ModeIcon className={`w-4 h-4 mr-2 ${isActive ? 'text-primary' : ''}`} />
                        <div className="flex-1">
                          <span>{KRONOS_MODE_INFO[modeKey].label}</span>
                        </div>
                        {isActive && <Check className="w-4 h-4 text-primary" />}
                      </DropdownMenuItem>
                    );
                  })}
                </DropdownMenuSubContent>
              </DropdownMenuSub>

              {/* Link to Project */}
              <DropdownMenuSub>
                <DropdownMenuSubTrigger className="text-foreground hover:bg-secondary">
                  <Link2 className="w-4 h-4 mr-2 text-primary" />
                  Link to Project
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent className="bg-popover border-border max-h-64 overflow-y-auto">
                  {userJobs.length === 0 ? (
                    <DropdownMenuItem disabled className="text-muted-foreground">
                      No projects found
                    </DropdownMenuItem>
                  ) : (
                    userJobs.map((job) => (
                      <DropdownMenuItem
                        key={job.id}
                        onClick={() => handleLinkProject(job.id)}
                        className={`text-foreground hover:bg-secondary ${currentJobId === job.id ? 'bg-primary/10' : ''}`}
                      >
                        <div className="flex-1 truncate">{job.title}</div>
                        {currentJobId === job.id && <Check className="w-4 h-4 text-primary ml-2" />}
                      </DropdownMenuItem>
                    ))
                  )}
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Messages area - ChatGPT style */}
      <ScrollArea className="flex-1">
        <div className="max-w-3xl mx-auto px-4 py-6">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center min-h-[50vh] text-center">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center mb-6 ring-1 ring-primary/30">
                <KronosIcon size="lg" className="text-primary" />
              </div>
              <h3 className="text-xl font-bold text-foreground mb-2 font-cinzel">
                How can I help you today?
              </h3>
              <p className="text-sm text-muted-foreground max-w-md mb-6">
                {mode === 'coverage' 
                  ? "Upload photos of suspected damage and I'll analyze for coverage determination."
                  : mode === 'adjuster'
                  ? "Send your supplement or estimate and I'll respond as an insurance adjuster would."
                  : "Share your situation and I'll provide strategic consulting advice."}
              </p>
              
              {/* Mode hint */}
              <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-secondary border border-border text-xs text-muted-foreground">
                <CurrentModeIcon className="w-4 h-4 text-primary" />
                <span>{KRONOS_MODE_INFO[mode].label}</span>
                <span className="text-muted-foreground/50">•</span>
                <span>{carrier?.name}</span>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {messages.map((message) => (
                <KronosChatMessage key={message.id} message={message} />
              ))}
              {isLoading && (
                <div className="flex gap-4 p-4">
                  <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                    <KronosIcon size="sm" className="text-primary-foreground" />
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex gap-1">
                      <span className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                    <span className="text-sm text-muted-foreground">Thinking...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Input area - ChatGPT style */}
      <div className="border-t border-border bg-card">
        <div className="max-w-3xl mx-auto px-4 py-4">
          <KronosChatInput
            onSendMessage={handleSendMessage}
            isLoading={isLoading}
            mode={mode}
          />
          <p className="text-xs text-center text-muted-foreground mt-3">
            Kratos GPT can make mistakes. Consider verifying important information.
          </p>
        </div>
      </div>
      </div>
    </div>
  );
};
