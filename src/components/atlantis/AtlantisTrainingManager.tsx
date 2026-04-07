import { useState, useEffect, useCallback } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { BookOpen, Upload, Trash2, FileText, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { extractTextFromPDF, isPDF } from '@/lib/pdfExtractor';
import { Json } from '@/integrations/supabase/types';

const CARRIERS = [
  'State Farm', 'Allstate', 'USAA', 'Farmers', 'Travelers',
  'Liberty Mutual', 'Safeco', 'Progressive', 'Nationwide', 'TWIA', 'Other',
];

interface TrainingPair {
  id: string;
  carrier: string | null;
  trade_category: string | null;
  notes: string | null;
  before_estimate: Json;
  after_estimate: Json;
  created_at: string;
}

interface AtlantisTrainingManagerProps {
  user: User;
  companyId: string | null;
}

export const AtlantisTrainingManager = ({ user, companyId }: AtlantisTrainingManagerProps) => {
  const [pairs, setPairs] = useState<TrainingPair[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [carrier, setCarrier] = useState('');
  const [tradeCategory, setTradeCategory] = useState('');
  const [notes, setNotes] = useState('');
  const [beforeText, setBeforeText] = useState('');
  const [afterText, setAfterText] = useState('');
  const [isProcessingBefore, setIsProcessingBefore] = useState(false);
  const [isProcessingAfter, setIsProcessingAfter] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const fetchPairs = useCallback(async () => {
    if (!companyId) { setIsLoading(false); return; }
    const { data, error } = await supabase
      .from('atlantis_training_pairs')
      .select('*')
      .eq('company_id', companyId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error loading training pairs:', error);
    } else {
      setPairs((data || []) as TrainingPair[]);
    }
    setIsLoading(false);
  }, [companyId]);

  useEffect(() => { fetchPairs(); }, [fetchPairs]);

  const handlePdfUpload = async (file: File, target: 'before' | 'after') => {
    if (!isPDF(file)) { toast.error('Please upload a PDF'); return; }

    const setProcessing = target === 'before' ? setIsProcessingBefore : setIsProcessingAfter;
    const setText = target === 'before' ? setBeforeText : setAfterText;

    setProcessing(true);
    try {
      const result = await extractTextFromPDF(file);
      if (!result.success || !result.text) {
        toast.error('Failed to extract text');
        return;
      }

      // Parse with Cipher
      const { data, error } = await supabase.functions.invoke('parse-job-data', {
        body: { rawText: result.text },
      });

      if (error || !data?.result) {
        toast.error('Failed to parse estimate');
        return;
      }

      setText(JSON.stringify(data.result, null, 2));
      toast.success(`${target === 'before' ? 'Before' : 'After'} estimate parsed (${data.result.materials?.length || 0} items)`);
    } catch {
      toast.error('Failed to process PDF');
    } finally {
      setProcessing(false);
    }
  };

  const handleSave = async () => {
    if (!beforeText || !afterText || !companyId) {
      toast.error('Please upload both before and after estimates');
      return;
    }

    setIsSaving(true);
    try {
      let beforeJson: Json, afterJson: Json;
      try {
        beforeJson = JSON.parse(beforeText) as Json;
        afterJson = JSON.parse(afterText) as Json;
      } catch {
        toast.error('Invalid JSON in estimate data');
        return;
      }

      const { error } = await supabase
        .from('atlantis_training_pairs')
        .insert({
          company_id: companyId,
          uploaded_by: user.id,
          carrier: carrier || null,
          trade_category: tradeCategory || null,
          before_estimate: beforeJson,
          after_estimate: afterJson,
          notes: notes || null,
        });

      if (error) throw error;

      toast.success('Training pair saved — Atlantis will use this for future supplements');
      setCarrier('');
      setTradeCategory('');
      setNotes('');
      setBeforeText('');
      setAfterText('');
      fetchPairs();
    } catch (err) {
      console.error('Save error:', err);
      toast.error('Failed to save training pair');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase
      .from('atlantis_training_pairs')
      .delete()
      .eq('id', id);

    if (error) {
      toast.error('Failed to delete');
    } else {
      setPairs(prev => prev.filter(p => p.id !== id));
      toast.success('Training pair removed');
    }
  };

  if (isLoading) return <LoadingSpinner size="md" text="Loading training data..." />;

  return (
    <div className="space-y-4">
      <Card className="border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-primary" />
            Upload Before & After Estimates
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Upload pairs of carrier estimates (before supplement) and final approved estimates (after supplement).
            Prometheus uses these to learn your supplementing patterns.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select value={carrier} onValueChange={setCarrier}>
              <SelectTrigger>
                <SelectValue placeholder="Carrier (optional)" />
              </SelectTrigger>
              <SelectContent>
                {CARRIERS.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
            <Input
              placeholder="Trade category (optional)"
              value={tradeCategory}
              onChange={(e) => setTradeCategory(e.target.value)}
            />
          </div>

          <Textarea
            placeholder="Notes about this pair (optional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="min-h-[50px] resize-none text-sm"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Before */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                <FileText className="w-3 h-3" /> Before (Carrier Estimate)
              </label>
              <div className="relative rounded-lg border-2 border-dashed border-muted-foreground/25 p-4 text-center hover:bg-muted/30 transition-colors">
                {isProcessingBefore ? (
                  <LoadingSpinner size="sm" text="Parsing..." />
                ) : beforeText ? (
                  <div className="text-xs text-green-600 font-medium">✓ Parsed — {JSON.parse(beforeText).materials?.length || 0} items</div>
                ) : (
                  <>
                    <Upload className="w-5 h-5 mx-auto mb-1 text-muted-foreground" />
                    <p className="text-xs text-muted-foreground">Upload before PDF</p>
                  </>
                )}
                <input
                  type="file"
                  accept=".pdf"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handlePdfUpload(file, 'before');
                    e.target.value = '';
                  }}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </div>
            </div>

            {/* Arrow */}
            <div className="hidden sm:flex items-center justify-center absolute left-1/2 -translate-x-1/2" style={{ display: 'none' }}>
              <ArrowRight className="w-5 h-5 text-muted-foreground" />
            </div>

            {/* After */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                <FileText className="w-3 h-3" /> After (Approved Supplement)
              </label>
              <div className="relative rounded-lg border-2 border-dashed border-muted-foreground/25 p-4 text-center hover:bg-muted/30 transition-colors">
                {isProcessingAfter ? (
                  <LoadingSpinner size="sm" text="Parsing..." />
                ) : afterText ? (
                  <div className="text-xs text-green-600 font-medium">✓ Parsed — {JSON.parse(afterText).materials?.length || 0} items</div>
                ) : (
                  <>
                    <Upload className="w-5 h-5 mx-auto mb-1 text-muted-foreground" />
                    <p className="text-xs text-muted-foreground">Upload after PDF</p>
                  </>
                )}
                <input
                  type="file"
                  accept=".pdf"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handlePdfUpload(file, 'after');
                    e.target.value = '';
                  }}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </div>
            </div>
          </div>

          <Button
            onClick={handleSave}
            disabled={!beforeText || !afterText || isSaving}
            className="w-full"
          >
            {isSaving ? <LoadingSpinner size="sm" /> : 'Save Training Pair'}
          </Button>
        </CardContent>
      </Card>

      {/* Existing pairs */}
      {pairs.length > 0 && (
        <Card className="border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Training Pairs ({pairs.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {pairs.map(pair => (
              <div key={pair.id} className="flex items-center justify-between rounded-lg border border-border p-3 bg-card">
                <div className="text-sm space-y-0.5">
                  <div className="font-medium text-foreground">
                    {pair.carrier || 'Any Carrier'}
                    {pair.trade_category && ` — ${pair.trade_category}`}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(pair.created_at).toLocaleDateString()}
                    {pair.notes && ` • ${pair.notes}`}
                  </div>
                </div>
                <Button variant="ghost" size="icon" onClick={() => handleDelete(pair.id)}>
                  <Trash2 className="w-4 h-4 text-destructive" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
};
