import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { MessageSquare, Waves, ChevronDown, ChevronRight, User, Bot, StickyNote } from 'lucide-react';
import { getCarrierById } from '@/lib/insuranceCarriers';
import { ClientCommsPdfExport } from './ClientCommsPdfExport';

interface KronosMessage {
  id: string;
  role: string;
  content: string;
  created_at: string;
}

interface KronosSessionWithMessages {
  id: string;
  carrier: string;
  mode: string;
  created_at: string;
  messages: KronosMessage[];
}

interface PrometheusEntry {
  id: string;
  carrier: string | null;
  notes: string | null;
  justification_language: unknown;
  status: string | null;
  created_at: string;
  total_supplement_value: number | null;
}

interface ClientCommunicationsProps {
  clientId: string;
  userId: string;
  clientName?: string;
}

export const ClientCommunications = ({ clientId, userId, clientName }: ClientCommunicationsProps) => {
  const [kratosSessions, setKratosSessions] = useState<KronosSessionWithMessages[]>([]);
  const [prometheusEntries, setPrometheusEntries] = useState<PrometheusEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedSessions, setExpandedSessions] = useState<Set<string>>(new Set());

  useEffect(() => {
    const loadCommunications = async () => {
      setLoading(true);

      // Fetch Kratos sessions linked to this client
      const { data: sessions } = await supabase
        .from('kronos_sessions')
        .select('id, carrier, mode, created_at')
        .eq('client_id', clientId)
        .order('created_at', { ascending: false });

      // Fetch messages for all sessions
      const sessionsWithMessages: KronosSessionWithMessages[] = [];
      if (sessions && sessions.length > 0) {
        const sessionIds = sessions.map(s => s.id);
        const { data: messages } = await supabase
          .from('kronos_messages')
          .select('id, role, content, created_at, session_id')
          .in('session_id', sessionIds)
          .order('created_at', { ascending: true });

        for (const session of sessions) {
          const sessionMessages = (messages || [])
            .filter((m: any) => m.session_id === session.id)
            .map((m: any) => ({
              id: m.id,
              role: m.role,
              content: m.content,
              created_at: m.created_at,
            }));
          sessionsWithMessages.push({ ...session, messages: sessionMessages });
        }
      }
      setKratosSessions(sessionsWithMessages);

      // Fetch Prometheus supplements linked to this client
      const { data: supplements } = await supabase
        .from('atlantis_supplements')
        .select('id, carrier, notes, justification_language, status, created_at, total_supplement_value')
        .eq('client_id', clientId)
        .order('created_at', { ascending: false });

      setPrometheusEntries((supplements as PrometheusEntry[]) || []);
      setLoading(false);
    };

    loadCommunications();
  }, [clientId]);

  const toggleSession = (sessionId: string) => {
    setExpandedSessions(prev => {
      const next = new Set(prev);
      if (next.has(sessionId)) next.delete(sessionId);
      else next.add(sessionId);
      return next;
    });
  };

  if (loading) {
    return <LoadingSpinner size="md" text="Loading communications..." />;
  }

  const totalItems = kratosSessions.length + prometheusEntries.length;

  if (totalItems === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground text-sm">
          No communications yet. Kratos GPT chat sessions and Prometheus supplement notes linked to this client will appear here.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Export Button */}
      <div className="flex justify-end">
        <ClientCommsPdfExport
          clientName={clientName || 'Client'}
          kratosSessions={kratosSessions}
          prometheusEntries={prometheusEntries}
        />
      </div>

      {/* Kratos GPT Sessions */}
      {kratosSessions.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-violet-500" />
            <h3 className="text-sm font-semibold uppercase tracking-wider text-foreground">
              Kratos GPT Sessions ({kratosSessions.length})
            </h3>
          </div>

          {kratosSessions.map(session => {
            const isExpanded = expandedSessions.has(session.id);
            const carrierInfo = getCarrierById(session.carrier);
            const carrierName = carrierInfo?.name || session.carrier;
            const dateStr = new Date(session.created_at).toLocaleDateString('en-US', {
              month: 'short', day: 'numeric', year: 'numeric',
            });
            const timeStr = new Date(session.created_at).toLocaleTimeString('en-US', {
              hour: 'numeric', minute: '2-digit',
            });

            return (
              <Collapsible key={session.id} open={isExpanded} onOpenChange={() => toggleSession(session.id)}>
                <CollapsibleTrigger asChild>
                  <Card className="cursor-pointer hover:bg-muted/50 transition-colors">
                    <CardContent className="p-3 flex items-center justify-between">
                      <div className="flex items-center gap-3 min-w-0">
                        {isExpanded ? (
                          <ChevronDown className="w-4 h-4 shrink-0 text-muted-foreground" />
                        ) : (
                          <ChevronRight className="w-4 h-4 shrink-0 text-muted-foreground" />
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium">{carrierName}</span>
                            <Badge variant="outline" className="text-[10px]">{session.mode}</Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {dateStr} at {timeStr} • {session.messages.length} messages
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </CollapsibleTrigger>

                <CollapsibleContent>
                  <Card className="mt-1 border-l-2 border-l-violet-500/50">
                    <CardContent className="p-0">
                      <ScrollArea className="max-h-96">
                        <div className="divide-y divide-border">
                          {session.messages.map(msg => (
                            <div
                              key={msg.id}
                              className={`p-3 ${msg.role === 'assistant' ? 'bg-muted/30' : ''}`}
                            >
                              <div className="flex items-center gap-2 mb-1">
                                {msg.role === 'user' ? (
                                  <User className="w-3.5 h-3.5 text-primary" />
                                ) : (
                                  <Bot className="w-3.5 h-3.5 text-violet-500" />
                                )}
                                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                  {msg.role === 'user' ? 'You' : 'Kratos GPT'}
                                </span>
                                <span className="text-[10px] text-muted-foreground">
                                  {new Date(msg.created_at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                                </span>
                              </div>
                              <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed pl-5">
                                {msg.content}
                              </p>
                            </div>
                          ))}
                          {session.messages.length === 0 && (
                            <div className="p-4 text-center text-xs text-muted-foreground">
                              No messages in this session
                            </div>
                          )}
                        </div>
                      </ScrollArea>
                    </CardContent>
                  </Card>
                </CollapsibleContent>
              </Collapsible>
            );
          })}
        </div>
      )}

      {/* Prometheus Supplement Notes */}
      {prometheusEntries.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Waves className="w-4 h-4 text-cyan-500" />
            <h3 className="text-sm font-semibold uppercase tracking-wider text-foreground">
              Prometheus Notes & Justifications ({prometheusEntries.length})
            </h3>
          </div>

          {prometheusEntries.map(entry => {
            const dateStr = new Date(entry.created_at).toLocaleDateString('en-US', {
              month: 'short', day: 'numeric', year: 'numeric',
            });

            // Parse justification language if it's an object/array
            let justifications: string[] = [];
            if (entry.justification_language) {
              if (Array.isArray(entry.justification_language)) {
                justifications = entry.justification_language.map((j: any) =>
                  typeof j === 'string' ? j : (j?.text || j?.justification || JSON.stringify(j))
                );
              } else if (typeof entry.justification_language === 'object') {
                justifications = Object.values(entry.justification_language as Record<string, unknown>).map((v: any) =>
                  typeof v === 'string' ? v : JSON.stringify(v)
                );
              }
            }

            const hasContent = entry.notes || justifications.length > 0;

            return (
              <Card key={entry.id} className="border-l-2 border-l-cyan-500/50">
                <CardContent className="p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{entry.carrier || 'Unknown Carrier'} Supplement</span>
                      {entry.status && (
                        <Badge variant={entry.status === 'complete' ? 'default' : 'outline'} className="text-[10px]">
                          {entry.status}
                        </Badge>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">{dateStr}</span>
                  </div>

                  {entry.total_supplement_value != null && entry.total_supplement_value > 0 && (
                    <p className="text-xs font-mono font-semibold text-primary">
                      RCV Increase: ${entry.total_supplement_value.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </p>
                  )}

                  {!hasContent && (
                    <p className="text-xs text-muted-foreground italic">No notes or justifications recorded</p>
                  )}

                  {entry.notes && (
                    <div className="bg-muted/30 rounded-md p-2.5">
                      <div className="flex items-center gap-1.5 mb-1">
                        <StickyNote className="w-3 h-3 text-muted-foreground" />
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Notes</span>
                      </div>
                      <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
                        {entry.notes}
                      </p>
                    </div>
                  )}

                  {justifications.length > 0 && (
                    <div className="bg-cyan-500/5 rounded-md p-2.5">
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <Bot className="w-3 h-3 text-cyan-500" />
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                          AI Justifications
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {justifications.map((j, idx) => (
                          <p key={idx} className="text-sm text-foreground leading-relaxed pl-1 border-l-2 border-cyan-500/30 ml-1">
                            {j}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
