import { useState, useRef, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MessageSquare, Send, Bot, User, AlertTriangle, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { extractTextFromPDF, isPDF } from '@/lib/pdfExtractor';

interface RevisionMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

interface BidData {
  trade_category: string;
  description: string;
  total: number;
  items: { name: string; quantity: number; unit: string; unit_price: number; total: number }[];
}

interface AtlantisRevisionChatProps {
  supplementId: string;
  onRevisionApplied: (newItems: unknown[], newTotal: number, newCombinedTotal: number) => void;
}

export const AtlantisRevisionChat = ({ supplementId, onRevisionApplied }: AtlantisRevisionChatProps) => {
  const [messages, setMessages] = useState<RevisionMessage[]>([]);
  const [input, setInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isProcessingBid, setIsProcessingBid] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const handleSendFeedback = async () => {
    if (!input.trim() || isSubmitting) return;

    const userMsg: RevisionMessage = { role: 'user', content: input.trim(), timestamp: new Date().toISOString() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsSubmitting(true);

    try {
      const { data, error } = await supabase.functions.invoke('atlantis-revise', {
        body: { supplement_id: supplementId, feedback: userMsg.content },
      });

      if (error) throw new Error(error.message);
      if (data?.error) {
        if (data.kept_original) {
          setMessages(prev => [...prev, {
            role: 'assistant',
            content: `⚠️ Revision rejected — it would decrease the total RCV from $${data.current_total?.toLocaleString()} to $${data.attempted_total?.toLocaleString()}. The estimate was kept as-is. Try requesting additions or upgrades instead.`,
            timestamp: new Date().toISOString(),
          }]);
        } else {
          throw new Error(data.error);
        }
        return;
      }

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `✅ ${data.revision_summary}\n\nNew supplement total: $${data.total_supplement_value?.toLocaleString('en-US', { minimumFractionDigits: 2 })}\nNew combined total: $${data.new_combined_total?.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
        timestamp: new Date().toISOString(),
      }]);

      onRevisionApplied(data.supplement_items, data.total_supplement_value, data.new_combined_total);
      toast.success('Supplement revised successfully');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Revision failed';
      toast.error(msg);
      setMessages(prev => [...prev, { role: 'assistant', content: `❌ ${msg}`, timestamp: new Date().toISOString() }]);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBidUpload = async (file: File) => {
    if (!isPDF(file)) {
      toast.error('Please upload a PDF bid');
      return;
    }

    setIsProcessingBid(true);
    try {
      const extractionResult = await extractTextFromPDF(file);
      if (!extractionResult.success || !extractionResult.text) {
        toast.error('Failed to extract text from bid PDF');
        return;
      }

      // Parse the bid using the parse-job-data function (Cipher)
      const { data: parsedBid, error: parseError } = await supabase.functions.invoke('parse-job-data', {
        body: { rawText: extractionResult.text },
      });

      if (parseError || !parsedBid?.result) {
        toast.error('Failed to parse bid document');
        return;
      }

      const materials = parsedBid.result.materials || [];
      const bidTotal = materials.reduce((sum: number, m: { totalCost?: number; quantity: number; unitCost: number }) => 
        sum + (m.totalCost || m.quantity * m.unitCost || 0), 0);
      const tradeCats = [...new Set(materials.map((m: { trade: string }) => m.trade))];
      const primaryTrade = tradeCats[0] as string || 'General';

      const bidData: BidData = {
        trade_category: primaryTrade,
        description: `Contractor bid from ${file.name} — ${materials.length} items`,
        total: bidTotal,
        items: materials.map((m: { item: string; quantity: number; unit?: string; unitCost: number; totalCost?: number }) => ({
          name: m.item,
          quantity: m.quantity,
          unit: m.unit || 'EA',
          unit_price: m.unitCost,
          total: m.totalCost || m.quantity * m.unitCost,
        })),
      };

      setMessages(prev => [...prev, {
        role: 'user',
        content: `📄 Uploaded bid: ${file.name}\nTrade: ${primaryTrade} | Total: $${bidTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}\n${materials.length} line items parsed by Extracta`,
        timestamp: new Date().toISOString(),
      }]);

      // Send bid to revision endpoint
      const { data, error } = await supabase.functions.invoke('atlantis-revise', {
        body: { supplement_id: supplementId, bid_data: bidData, feedback: `Replace ${primaryTrade} items with uploaded contractor bid.` },
      });

      if (error) throw new Error(error.message);
      if (data?.error) {
        if (data.kept_original) {
          setMessages(prev => [...prev, {
            role: 'assistant',
            content: `⚠️ Bid would decrease total RCV. The bid has been added as supplemental instead of replacing existing items.`,
            timestamp: new Date().toISOString(),
          }]);
        } else {
          throw new Error(data.error);
        }
        return;
      }

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `✅ ${data.revision_summary}\n\nNew supplement total: $${data.total_supplement_value?.toLocaleString('en-US', { minimumFractionDigits: 2 })}\nNew combined total: $${data.new_combined_total?.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
        timestamp: new Date().toISOString(),
      }]);

      onRevisionApplied(data.supplement_items, data.total_supplement_value, data.new_combined_total);
      toast.success('Bid applied to supplement');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to process bid';
      toast.error(msg);
    } finally {
      setIsProcessingBid(false);
    }
  };

  return (
    <Card className="border-border">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-primary" />
          Revise Supplement
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Messages */}
        <div ref={scrollRef} className="max-h-[300px] overflow-y-auto space-y-2 rounded-lg bg-muted/30 p-3 border border-border min-h-[80px]">
          {messages.length === 0 && (
            <p className="text-xs text-muted-foreground text-center py-4">
              Tell Prometheus what to change, or upload a contractor bid to replace trade items.
            </p>
          )}
          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`flex items-start gap-2 max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <div className="shrink-0 mt-0.5">
                  {msg.role === 'user'
                    ? <User className="w-4 h-4 text-muted-foreground" />
                    : <Bot className="w-4 h-4 text-primary" />}
                </div>
                <div className={`rounded-lg px-3 py-2 text-sm whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-card border border-border text-foreground'
                }`}>
                  {msg.content}
                </div>
              </div>
            </div>
          ))}
          {isSubmitting && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <LoadingSpinner size="sm" />
              Revising supplement...
            </div>
          )}
        </div>

        {/* Input area */}
        <div className="flex gap-2">
          <Textarea
            placeholder="Request changes: 'Add ice & water shield' or 'Increase shingle quantity to 35 SQ'..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendFeedback();
              }
            }}
            disabled={isSubmitting || isProcessingBid}
            className="min-h-[60px] resize-none text-sm"
          />
          <div className="flex flex-col gap-1.5">
            <Button
              size="icon"
              onClick={handleSendFeedback}
              disabled={!input.trim() || isSubmitting || isProcessingBid}
              title="Send feedback"
            >
              <Send className="w-4 h-4" />
            </Button>
            <div className="relative">
              <Button
                size="icon"
                variant="outline"
                disabled={isSubmitting || isProcessingBid}
                title="Upload contractor bid PDF"
              >
                {isProcessingBid ? <LoadingSpinner size="sm" /> : <Upload className="w-4 h-4" />}
              </Button>
              <input
                type="file"
                accept=".pdf"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleBidUpload(file);
                  e.target.value = '';
                }}
                disabled={isSubmitting || isProcessingBid}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
          <AlertTriangle className="w-3 h-3" />
          RCV Failsafe: Revisions that would lower the estimate total will be rejected
        </div>
      </CardContent>
    </Card>
  );
};
