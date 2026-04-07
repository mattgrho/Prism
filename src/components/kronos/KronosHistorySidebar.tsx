import { useState, useEffect } from 'react';
import { format, isToday, isYesterday, isThisWeek, isThisMonth, parseISO } from 'date-fns';
import { History, ChevronLeft, ChevronRight, MessageSquare, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { supabase } from '@/integrations/supabase/client';
import { getCarrierById } from '@/lib/insuranceCarriers';
import { cn } from '@/lib/utils';

interface KronosSession {
  id: string;
  carrier: string;
  mode: string;
  created_at: string;
  job_id?: string | null;
}

interface KronosHistorySidebarProps {
  userId: string;
  currentSessionId: string;
  onSelectSession: (session: KronosSession) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

interface GroupedSessions {
  today: KronosSession[];
  yesterday: KronosSession[];
  thisWeek: KronosSession[];
  thisMonth: KronosSession[];
  older: KronosSession[];
}

export const KronosHistorySidebar = ({
  userId,
  currentSessionId,
  onSelectSession,
  isCollapsed,
  onToggleCollapse,
}: KronosHistorySidebarProps) => {
  const [sessions, setSessions] = useState<KronosSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadSessions = async () => {
      try {
        const { data, error } = await supabase
          .from('kronos_sessions')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false });

        if (error) throw error;
        setSessions(data || []);
      } catch (error) {
        console.error('Error loading sessions:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadSessions();
  }, [userId]);

  const groupSessionsByDate = (sessions: KronosSession[]): GroupedSessions => {
    const groups: GroupedSessions = {
      today: [],
      yesterday: [],
      thisWeek: [],
      thisMonth: [],
      older: [],
    };

    sessions.forEach((session) => {
      const date = parseISO(session.created_at);
      if (isToday(date)) {
        groups.today.push(session);
      } else if (isYesterday(date)) {
        groups.yesterday.push(session);
      } else if (isThisWeek(date)) {
        groups.thisWeek.push(session);
      } else if (isThisMonth(date)) {
        groups.thisMonth.push(session);
      } else {
        groups.older.push(session);
      }
    });

    return groups;
  };

  const groupedSessions = groupSessionsByDate(sessions);

  const renderSessionGroup = (title: string, sessions: KronosSession[]) => {
    if (sessions.length === 0) return null;

    return (
      <div className="mb-4">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-3 mb-2">
          {title}
        </h3>
        <div className="space-y-1">
          {sessions.map((session) => {
            const carrier = getCarrierById(session.carrier);
            const isActive = session.id === currentSessionId;

            return (
              <button
                key={session.id}
                onClick={() => onSelectSession(session)}
                className={cn(
                  "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left transition-colors group",
                  isActive
                    ? "bg-primary/20 text-primary"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                <MessageSquare className="w-4 h-4 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm truncate">
                    {carrier?.name || session.carrier}
                  </p>
                  <p className="text-xs text-muted-foreground capitalize truncate">
                    {session.mode} • {format(parseISO(session.created_at), 'h:mm a')}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  if (isCollapsed) {
    return (
      <div className="w-12 border-r border-border bg-card flex flex-col items-center py-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleCollapse}
          className="text-muted-foreground hover:text-foreground hover:bg-secondary mb-4"
        >
          <ChevronRight className="w-4 h-4" />
        </Button>
        <div className="flex flex-col items-center gap-3">
          <History className="w-5 h-5 text-muted-foreground" />
        </div>
      </div>
    );
  }

  return (
    <div className="w-64 border-r border-border bg-card flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">History</span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleCollapse}
          className="text-muted-foreground hover:text-foreground hover:bg-secondary h-8 w-8"
        >
          <ChevronLeft className="w-4 h-4" />
        </Button>
      </div>

      {/* Sessions list */}
      <ScrollArea className="flex-1">
        <div className="p-2">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : sessions.length === 0 ? (
            <div className="text-center py-8 px-4">
              <MessageSquare className="w-8 h-8 text-muted-foreground/50 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No conversations yet</p>
            </div>
          ) : (
            <>
              {renderSessionGroup('Today', groupedSessions.today)}
              {renderSessionGroup('Yesterday', groupedSessions.yesterday)}
              {renderSessionGroup('This Week', groupedSessions.thisWeek)}
              {renderSessionGroup('This Month', groupedSessions.thisMonth)}
              {renderSessionGroup('Older', groupedSessions.older)}
            </>
          )}
        </div>
      </ScrollArea>
    </div>
  );
};
