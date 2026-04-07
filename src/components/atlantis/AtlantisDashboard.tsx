import { useState, useEffect, useCallback } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Waves, Zap, AlertTriangle, FileText, RotateCcw, DollarSign, Layers, Lightbulb, Download, Shield, Upload, CheckCircle2, Eye, BookOpen, History, Camera, X, Trash2, StickyNote } from 'lucide-react';
import { toast } from 'sonner';
import { TRADE_COLORS } from '@/lib/constants';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { Textarea } from '@/components/ui/textarea';
import { motion, AnimatePresence } from 'framer-motion';
import { extractTextFromPDF, isPDF } from '@/lib/pdfExtractor';
import { AtlantisRevisionChat } from './AtlantisRevisionChat';
import { AtlantisTrainingManager } from './AtlantisTrainingManager';
import { AtlantisSupplementHistory } from './AtlantisSupplementHistory';
import { PrometheusItemManager } from './PrometheusItemManager';
import { ClientSelector } from '@/components/shared/ClientSelector';
import { CrmClientPrompt } from '@/components/shared/CrmClientPrompt';
import { useXactimateCatalog } from '@/hooks/useXactimateCatalog';

const CARRIERS = [
  'State Farm', 'Allstate', 'USAA', 'Farmers', 'Travelers',
  'Liberty Mutual', 'Safeco', 'Progressive', 'Nationwide', 'TWIA',
];

const US_STATES = [
  { code: 'AL', name: 'Alabama' }, { code: 'AR', name: 'Arkansas' }, { code: 'AZ', name: 'Arizona' },
  { code: 'CA', name: 'California' }, { code: 'CO', name: 'Colorado' }, { code: 'CT', name: 'Connecticut' },
  { code: 'FL', name: 'Florida' }, { code: 'GA', name: 'Georgia' }, { code: 'IL', name: 'Illinois' },
  { code: 'IN', name: 'Indiana' }, { code: 'LA', name: 'Louisiana' }, { code: 'MI', name: 'Michigan' },
  { code: 'MN', name: 'Minnesota' }, { code: 'MO', name: 'Missouri' }, { code: 'MS', name: 'Mississippi' },
  { code: 'NC', name: 'North Carolina' }, { code: 'NE', name: 'Nebraska' }, { code: 'NJ', name: 'New Jersey' },
  { code: 'NY', name: 'New York' }, { code: 'OH', name: 'Ohio' }, { code: 'OK', name: 'Oklahoma' },
  { code: 'PA', name: 'Pennsylvania' }, { code: 'SC', name: 'South Carolina' }, { code: 'TN', name: 'Tennessee' },
  { code: 'TX', name: 'Texas' }, { code: 'VA', name: 'Virginia' },
];

const LOADING_MESSAGES = [
  'Reading carrier estimate...',
  'Analyzing gaps...',
  'Verifying measurements...',
  'Building line items...',
  'Applying RCV failsafe...',
  'Writing justification language...',
  'Finalizing supplement...',
];

interface SupplementItem {
  item_name: string;
  xactimate_code: string | null;
  trade_category: string;
  unit: string;
  quantity: number;
  unit_price: number;
  total: number;
  justification: string;
  is_new?: boolean;
  is_original?: boolean;
  line_number?: string | null;
}

interface AtlantisResult {
  id: string;
  carrier: string;
  status: string;
  input_summary: {
    title: string;
    items_paid: number;
    total_paid: number;
    customer_name?: string;
    address?: string;
    eagleview_used?: boolean;
    removed_items?: string[];
  };
  line_items: {
    original_items: SupplementItem[];
    supplement_items: SupplementItem[];
  };
  justification_language: { strategy: string; uppa_flags: string[] };
  total_supplement_value: number;
  created_at: string;
  pdf_path?: string;
}

interface FailsafeReport {
  items_removed: number;
  removed_details: string[];
  original_total: number;
  supplement_total: number;
  new_combined_total: number;
}

interface EagleViewData {
  roofSquares: number;
  wasteFactor: number;
  eavesLF: number;
  rakesLF: number;
  ridgesLF: number;
  hipsLF: number;
  valleysLF: number;
  predominantPitch: string;
  stories: number;
  totalArea: number;
  facetCount: number;
}

interface JobOption {
  id: string;
  title: string;
  created_at: string;
}

interface AtlantisDashboardProps {
  user: User;
  isAdmin?: boolean;
}

export const AtlantisDashboard = ({ user, isAdmin = false }: AtlantisDashboardProps) => {
  const [userCompanyId, setUserCompanyId] = useState<string | null>(null);
  const [jobs, setJobs] = useState<JobOption[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string>('');
  const [selectedCarrier, setSelectedCarrier] = useState<string>('');
  const [selectedState, setSelectedState] = useState<string>('TX');
  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);
  const [result, setResult] = useState<AtlantisResult | null>(null);
  const [failsafeReport, setFailsafeReport] = useState<FailsafeReport | null>(null);
  const [isLoadingJobs, setIsLoadingJobs] = useState(true);
  const [eagleViewData, setEagleViewData] = useState<EagleViewData | null>(null);
  const [isProcessingEagleView, setIsProcessingEagleView] = useState(false);
  const [eagleViewDragOver, setEagleViewDragOver] = useState(false);
  const [uploadedPhotos, setUploadedPhotos] = useState<File[]>([]);
  const [photoDragOver, setPhotoDragOver] = useState(false);
  const [selectedClientId, setSelectedClientId] = useState('');
  const [supplementNotes, setSupplementNotes] = useState('');
  const [showCrmPrompt, setShowCrmPrompt] = useState(false);
  const [clientDocCount, setClientDocCount] = useState(0);

  const { items: catalogItems } = useXactimateCatalog(userCompanyId);

  // Load user's company ID
  useEffect(() => {
    const fetchCompanyId = async () => {
      const { data } = await supabase
        .from('user_companies')
        .select('company_id')
        .eq('user_id', user.id)
        .limit(1)
        .maybeSingle();
      setUserCompanyId(data?.company_id || null);
    };
    fetchCompanyId();
  }, [user.id]);

  // Fetch CRM document count when client changes
  useEffect(() => {
    if (!selectedClientId || selectedClientId === 'none') {
      setClientDocCount(0);
      return;
    }
    const fetchDocCount = async () => {
      const { count } = await supabase
        .from('client_documents')
        .select('id', { count: 'exact', head: true })
        .eq('client_id', selectedClientId);
      setClientDocCount(count || 0);
    };
    fetchDocCount();
  }, [selectedClientId]);

  useEffect(() => {
    const fetchJobs = async () => {
      const { data, error } = await supabase
        .from('jobs')
        .select('id, title, created_at')
        .eq('user_id', user.id)
        .order('last_saved', { ascending: false });

      if (error) {
        console.error('Failed to load jobs:', error);
      } else {
        setJobs(data || []);
      }
      setIsLoadingJobs(false);
    };
    fetchJobs();
  }, [user.id]);

  // Cycle loading messages
  useEffect(() => {
    if (!isGenerating) return;
    const interval = setInterval(() => {
      setLoadingMsgIdx(prev => (prev + 1) % LOADING_MESSAGES.length);
    }, 3500);
    return () => clearInterval(interval);
  }, [isGenerating]);

  // EagleView upload handler
  const handleEagleViewFile = useCallback(async (file: File) => {
    if (!isPDF(file)) {
      toast.error('Please upload a PDF file');
      return;
    }

    setIsProcessingEagleView(true);

    try {
      const extractionResult = await extractTextFromPDF(file);

      if (!extractionResult.success || !extractionResult.text) {
        toast.error(extractionResult.error || 'Failed to extract text from PDF');
        return;
      }

      const { data, error } = await supabase.functions.invoke('parse-eagleview', {
        body: { rawText: extractionResult.text },
      });

      if (error || !data?.success || !data?.measurements) {
        toast.error(data?.error || 'Failed to parse EagleView data');
        return;
      }

      const measurements: EagleViewData = {
        roofSquares: data.measurements.roofSquares || 0,
        wasteFactor: data.measurements.wasteFactor || 10,
        eavesLF: data.measurements.eavesLF || 0,
        rakesLF: data.measurements.rakesLF || 0,
        ridgesLF: data.measurements.ridgesLF || 0,
        hipsLF: data.measurements.hipsLF || 0,
        valleysLF: data.measurements.valleysLF || 0,
        predominantPitch: data.measurements.predominantPitch || '',
        stories: data.measurements.stories || 1,
        totalArea: data.measurements.totalArea || 0,
        facetCount: data.measurements.facetCount || 0,
      };

      setEagleViewData(measurements);
      toast.success('EagleView measurements loaded — will verify quantities during generation');
    } catch (err) {
      console.error('EagleView upload error:', err);
      toast.error('Failed to process EagleView PDF');
    } finally {
      setIsProcessingEagleView(false);
    }
  }, []);

  // Convert files to base64 for the edge function
  const filesToBase64 = useCallback(async (files: File[]): Promise<Array<{ name: string; type: string; data: string }>> => {
    const results = [];
    for (const file of files) {
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = '';
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      results.push({
        name: file.name,
        type: file.type,
        data: btoa(binary),
      });
    }
    return results;
  }, []);

  const handleGenerate = useCallback(async () => {
    if (!selectedJobId || !selectedCarrier) {
      toast.error('Please select a job and carrier');
      return;
    }

    setIsGenerating(true);
    setLoadingMsgIdx(0);
    setResult(null);
    setFailsafeReport(null);

    try {
      // Encode uploaded photos
      const photoData = uploadedPhotos.length > 0 ? await filesToBase64(uploadedPhotos) : undefined;

      const clientId = selectedClientId && selectedClientId !== 'none' ? selectedClientId : undefined;

      const { data, error } = await supabase.functions.invoke('atlantis-generate', {
        body: {
          job_id: selectedJobId,
          carrier: selectedCarrier,
          state: selectedState,
          eagleview_data: eagleViewData,
          photos: photoData,
          cross_reference: true,
          client_id: clientId,
          notes: supplementNotes.trim() || undefined,
        },
      });

      if (error) throw new Error(error.message || 'Generation failed');
      if (data?.error) throw new Error(data.error);

      if (data?.supplement) {
        setResult(data.supplement as AtlantisResult);
        if (data.failsafe_report) {
          setFailsafeReport(data.failsafe_report as FailsafeReport);
        }
        toast.success('Supplement generated successfully!');

        // Save notes if provided
        if (supplementNotes.trim() && data.supplement?.id) {
          await supabase.from('atlantis_supplements').update({ notes: supplementNotes.trim() }).eq('id', data.supplement.id);
        }

        // Prompt CRM client creation if no client was linked
        const clientId = selectedClientId && selectedClientId !== 'none' ? selectedClientId : undefined;
        if (!clientId) {
          setShowCrmPrompt(true);
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate supplement';
      console.error('Prometheus generation error:', message);
      toast.error(message);
    } finally {
      setIsGenerating(false);
    }
  }, [selectedJobId, selectedCarrier, selectedState, eagleViewData, uploadedPhotos, filesToBase64, supplementNotes, selectedClientId]);

  const handleReset = () => {
    setResult(null);
    setFailsafeReport(null);
    setSelectedJobId('');
    setSelectedCarrier('');
    setEagleViewData(null);
    setUploadedPhotos([]);
    setSelectedClientId('');
    setSupplementNotes('');
  };

  // Add a custom item to the current supplement
  const handleAddSupplementItem = useCallback(async (newItem: SupplementItem) => {
    if (!result) return;
    const updatedItems = [...(result.line_items?.supplement_items || []), newItem];
    const newTotal = updatedItems.reduce((sum, i) => sum + (i.total || 0), 0);

    await supabase.from('atlantis_supplements').update({
      line_items: JSON.parse(JSON.stringify({ original_items: result.line_items?.original_items || [], supplement_items: updatedItems })),
      total_supplement_value: newTotal,
      updated_at: new Date().toISOString(),
    }).eq('id', result.id);

    setResult(prev => prev ? { ...prev, line_items: { ...prev.line_items, supplement_items: updatedItems }, total_supplement_value: newTotal } : null);
    setFailsafeReport(prev => prev ? { ...prev, supplement_total: newTotal, new_combined_total: (prev.original_total || 0) + newTotal } : null);
    toast.success(`Added: ${newItem.item_name}`);
  }, [result]);

  // Delete a supplement item
  const handleDeleteSupplementItem = useCallback(async (index: number) => {
    if (!result) return;
    const updatedItems = result.line_items.supplement_items.filter((_, i) => i !== index);
    const newTotal = updatedItems.reduce((sum, i) => sum + (i.total || 0), 0);

    await supabase.from('atlantis_supplements').update({
      line_items: JSON.parse(JSON.stringify({ original_items: result.line_items?.original_items || [], supplement_items: updatedItems })),
      total_supplement_value: newTotal,
      updated_at: new Date().toISOString(),
    }).eq('id', result.id);

    setResult(prev => prev ? { ...prev, line_items: { ...prev.line_items, supplement_items: updatedItems }, total_supplement_value: newTotal } : null);
    setFailsafeReport(prev => prev ? { ...prev, supplement_total: newTotal, new_combined_total: (prev.original_total || 0) + newTotal } : null);
    toast.success('Item removed');
  }, [result]);

  // Handle CRM client creation linking
  const handleCrmClientCreated = useCallback(async (clientId: string) => {
    if (result?.id) {
      await supabase.from('atlantis_supplements').update({ client_id: clientId }).eq('id', result.id);
    }
    setSelectedClientId(clientId);
  }, [result]);

  const getTradeColor = (trade: string) => {
    const colors = TRADE_COLORS[trade];
    if (colors) return { backgroundColor: colors.bg, color: colors.text, borderColor: colors.border };
    return {};
  };

  // Generate and export PDF
  const handleExportPdf = useCallback(() => {
    if (!result) return;

    const originalItems = result.line_items?.original_items || [];
    const supplementItems = result.line_items?.supplement_items || [];
    const originalTotal = result.input_summary?.total_paid || 0;
    const supplementTotal = result.total_supplement_value || 0;
    const combinedTotal = originalTotal + supplementTotal;
    const customerName = result.input_summary?.customer_name || 'Homeowner';
    const address = result.input_summary?.address || '';

    const pdfWindow = window.open('', '_blank');
    if (!pdfWindow) {
      toast.error('Popup blocked — please allow popups for PDF export');
      return;
    }

    const buildRows = (items: SupplementItem[], isSupp: boolean) =>
      items.map((item) => `
        <tr style="border-bottom:1px solid #e5e7eb;">
          <td style="padding:6px 8px;font-size:12px;">${item.item_name}${item.xactimate_code ? `<br><span style="font-size:10px;color:#888;font-family:monospace;">${item.xactimate_code}</span>` : ''}</td>
          <td style="padding:6px 8px;font-size:11px;">${item.trade_category}</td>
          <td style="padding:6px 8px;text-align:right;font-size:12px;font-family:monospace;">${item.quantity}</td>
          <td style="padding:6px 8px;font-size:11px;">${item.unit}</td>
          <td style="padding:6px 8px;text-align:right;font-size:12px;font-family:monospace;">$${item.unit_price.toFixed(2)}</td>
          <td style="padding:6px 8px;text-align:right;font-size:12px;font-family:monospace;font-weight:600;">$${item.total.toFixed(2)}</td>
          <td style="padding:6px 8px;"><span style="display:inline-block;padding:2px 8px;border-radius:9999px;font-size:10px;font-weight:600;background:${isSupp ? '#dbeafe' : '#f0fdf4'};color:${isSupp ? '#1e40af' : '#166534'};border:1px solid ${isSupp ? '#93c5fd' : '#86efac'};">${isSupp ? 'SUPPLEMENT' : 'ORIGINAL'}</span></td>
        </tr>
      `).join('');

    const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Prometheus Supplement — ${customerName}</title>
<style>
  @media print { body { margin: 0; } .no-print { display: none; } }
  body { font-family: 'Segoe UI', system-ui, sans-serif; color: #1a1a1a; max-width: 900px; margin: 0 auto; padding: 20px; }
  table { width: 100%; border-collapse: collapse; }
  th { background: #0A1628; color: white; padding: 8px; text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; }
  th:nth-child(3), th:nth-child(5), th:nth-child(6) { text-align: right; }
</style></head><body>
<div style="display:flex;align-items:center;justify-content:space-between;border-bottom:3px solid #0A1628;padding-bottom:12px;margin-bottom:20px;">
  <div>
    <h1 style="margin:0;font-size:24px;color:#0A1628;">Prometheus Supplement Report</h1>
    <p style="margin:4px 0 0;color:#666;font-size:13px;">Generated ${new Date().toLocaleDateString()} • ${result.carrier}</p>
  </div>
  <div style="text-align:right;">
    <p style="margin:0;font-size:13px;font-weight:600;">${customerName}</p>
    ${address ? `<p style="margin:2px 0 0;font-size:12px;color:#666;">${address}</p>` : ''}
  </div>
</div>

<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:20px;">
  <div style="background:#f0fdf4;border:1px solid #86efac;border-radius:8px;padding:12px;">
    <p style="margin:0;font-size:11px;color:#166534;">Original Estimate (RCV)</p>
    <p style="margin:4px 0 0;font-size:22px;font-weight:700;color:#166534;">$${originalTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
  </div>
  <div style="background:#dbeafe;border:1px solid #93c5fd;border-radius:8px;padding:12px;">
    <p style="margin:0;font-size:11px;color:#1e40af;">Supplement Value</p>
    <p style="margin:4px 0 0;font-size:22px;font-weight:700;color:#1e40af;">+$${supplementTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
  </div>
  <div style="background:#0A1628;border-radius:8px;padding:12px;">
    <p style="margin:0;font-size:11px;color:#94a3b8;">New Combined Total</p>
    <p style="margin:4px 0 0;font-size:22px;font-weight:700;color:#fff;">$${combinedTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
  </div>
</div>

${eagleViewData ? `<div style="background:#fffbeb;border:1px solid #fbbf24;border-radius:8px;padding:10px 14px;margin-bottom:16px;font-size:12px;color:#92400e;">
  <strong>✓ EagleView Verified</strong> — Roof: ${eagleViewData.roofSquares} SQ (${eagleViewData.totalArea} SF) | Pitch: ${eagleViewData.predominantPitch} | Ridges: ${eagleViewData.ridgesLF} LF | Hips: ${eagleViewData.hipsLF} LF
</div>` : ''}

<h2 style="font-size:15px;margin:16px 0 8px;color:#0A1628;">Original Estimate Items</h2>
<table>
  <thead><tr><th>Item</th><th>Trade</th><th>Qty</th><th>Unit</th><th>Unit Price</th><th>Total</th><th>Source</th></tr></thead>
  <tbody>${buildRows(originalItems, false)}</tbody>
  <tfoot><tr style="background:#f0fdf4;font-weight:700;">
    <td colspan="5" style="padding:8px;font-size:13px;">Original Estimate Total</td>
    <td style="padding:8px;text-align:right;font-size:14px;font-family:monospace;">$${originalTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
    <td></td>
  </tr></tfoot>
</table>

<h2 style="font-size:15px;margin:24px 0 8px;color:#1e40af;">Supplement Items</h2>
<table>
  <thead><tr><th>Item</th><th>Trade</th><th>Qty</th><th>Unit</th><th>Unit Price</th><th>Total</th><th>Source</th></tr></thead>
  <tbody>${buildRows(supplementItems, true)}</tbody>
  <tfoot><tr style="background:#dbeafe;font-weight:700;">
    <td colspan="5" style="padding:8px;font-size:13px;">Supplement Total</td>
    <td style="padding:8px;text-align:right;font-size:14px;font-family:monospace;">+$${supplementTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
    <td></td>
  </tr></tfoot>
</table>

${supplementItems.some(i => i.justification) ? `
<h2 style="font-size:15px;margin:24px 0 8px;color:#0A1628;">Justification Language</h2>
${supplementItems.filter(i => i.justification && i.justification !== 'Original carrier estimate line item').map(i => `
  <div style="border-left:3px solid #2563eb;padding:8px 12px;margin-bottom:8px;background:#f8fafc;border-radius:0 6px 6px 0;">
    <p style="margin:0;font-size:12px;font-weight:600;color:#1e3a5f;">${i.item_name}</p>
    <p style="margin:4px 0 0;font-size:12px;color:#475569;">${i.justification}</p>
  </div>
`).join('')}` : ''}

${result.justification_language?.strategy ? `
<div style="margin-top:20px;padding:12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;">
  <p style="margin:0;font-size:12px;font-weight:600;color:#0A1628;">Carrier Strategy Notes</p>
  <p style="margin:6px 0 0;font-size:12px;color:#475569;">${result.justification_language.strategy}</p>
</div>` : ''}

<div style="margin-top:24px;border-top:2px solid #0A1628;padding-top:8px;text-align:center;">
  <p style="margin:0;font-size:10px;color:#94a3b8;">Generated by Prism | Prism Intelligence LLC | prismintelligence.com</p>
  <p style="margin:2px 0 0;font-size:10px;color:#94a3b8;">© ${new Date().getFullYear()} Prism Intelligence LLC. All rights reserved. RCV Failsafe: Estimate total verified to be ≥ original</p>
</div>

<div class="no-print" style="text-align:center;margin-top:20px;">
  <button onclick="window.print()" style="padding:10px 24px;background:#0A1628;color:white;border:none;border-radius:6px;font-size:14px;cursor:pointer;">Print / Save as PDF</button>
</div>
</body></html>`;

    pdfWindow.document.write(html);
    pdfWindow.document.close();
    toast.success('PDF opened — use Print to save');
  }, [result, eagleViewData]);

  // Handle revision applied from chat
  const handleRevisionApplied = useCallback((newItems: unknown[], newTotal: number, newCombinedTotal: number) => {
    if (!result) return;
    setResult(prev => prev ? {
      ...prev,
      line_items: {
        ...prev.line_items,
        supplement_items: newItems as SupplementItem[],
      },
      total_supplement_value: newTotal,
    } : null);
    setFailsafeReport(prev => prev ? {
      ...prev,
      supplement_total: newTotal,
      new_combined_total: newCombinedTotal,
    } : null);
  }, [result]);

  // Load a saved supplement back into the result view
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleLoadFromHistory = useCallback((record: any) => {
    const rec = record as AtlantisResult;
    setResult(rec);
    setFailsafeReport({
      items_removed: 0,
      removed_details: [],
      original_total: (rec.input_summary?.total_paid || 0),
      supplement_total: rec.total_supplement_value || 0,
      new_combined_total: (rec.input_summary?.total_paid || 0) + (rec.total_supplement_value || 0),
    });
    toast.success('Supplement loaded — you can review and re-export');
  }, []);

  // Load supplement context for Prism
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleLoadToPrism = useCallback((record: any) => {
    try {
      sessionStorage.setItem('prism_atlantis_context', JSON.stringify(record));
      toast.success('Supplement loaded as Kratos GPT context — switch to Kratos GPT to use it');
    } catch {
      toast.error('Failed to prepare Kratos GPT context');
    }
  }, []);

  if (isLoadingJobs) {
    return <LoadingSpinner size="lg" text="Loading Prometheus..." />;
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="flex items-center justify-center gap-3">
          <Waves className="w-8 h-8 text-primary" />
           <h1 className="text-3xl font-display font-bold bg-gradient-to-r from-primary via-blue-500 to-cyan-500 bg-clip-text text-transparent">
             Prometheus
           </h1>
        </div>
        <p className="text-muted-foreground text-sm max-w-md mx-auto">
          AI supplement generator with RCV failsafe — estimates only go up, never down.
        </p>
      </div>

      {/* Admin Training Tab */}
      {isAdmin ? (
        <Tabs defaultValue="generate" className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-4">
            <TabsTrigger value="generate" className="flex items-center gap-2">
              <Zap className="w-4 h-4" />
              Generate
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-2">
              <History className="w-4 h-4" />
              History
            </TabsTrigger>
            <TabsTrigger value="training" className="flex items-center gap-2">
              <BookOpen className="w-4 h-4" />
              Training Data
            </TabsTrigger>
          </TabsList>
          <TabsContent value="generate">
            {renderMainContent()}
          </TabsContent>
          <TabsContent value="history">
            <AtlantisSupplementHistory
              user={user}
              onLoadToView={handleLoadFromHistory}
              onLoadToPrism={handleLoadToPrism}
            />
          </TabsContent>
          <TabsContent value="training">
            <AtlantisTrainingManager user={user} companyId={userCompanyId} />
          </TabsContent>
        </Tabs>
      ) : (
        <Tabs defaultValue="generate" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="generate" className="flex items-center gap-2">
              <Zap className="w-4 h-4" />
              Generate
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-2">
              <History className="w-4 h-4" />
              History
            </TabsTrigger>
          </TabsList>
          <TabsContent value="generate">
            {renderMainContent()}
          </TabsContent>
          <TabsContent value="history">
            <AtlantisSupplementHistory
              user={user}
              onLoadToView={handleLoadFromHistory}
              onLoadToPrism={handleLoadToPrism}
            />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );

  function renderMainContent() {
    return (
      <>
        {!result ? (
          <div className="space-y-4">
            {/* Generation Form */}
            <Card className="border-border">
              <CardContent className="pt-6 space-y-6">
                {/* Step 1: Job selector */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground flex items-center gap-2">
                    <FileText className="w-4 h-4 text-muted-foreground" />
                    Step 1 — Select Job
                  </label>
                  <Select value={selectedJobId} onValueChange={setSelectedJobId} disabled={isGenerating}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Choose an Extracta estimate..." />
                    </SelectTrigger>
                    <SelectContent>
                      {jobs.length === 0 ? (
                        <SelectItem value="none" disabled>No jobs found — parse an estimate first</SelectItem>
                      ) : (
                        jobs.map(j => (
                          <SelectItem key={j.id} value={j.id}>
                            {j.title} — {new Date(j.created_at).toLocaleDateString()}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>

                {/* Step 2: Carrier + State selector */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground flex items-center gap-2">
                    <Layers className="w-4 h-4 text-muted-foreground" />
                    Step 2 — Select Carrier &amp; State
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <Select value={selectedCarrier} onValueChange={setSelectedCarrier} disabled={isGenerating}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Carrier..." />
                      </SelectTrigger>
                      <SelectContent>
                        {CARRIERS.map(c => (
                          <SelectItem key={c} value={c}>{c}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select value={selectedState} onValueChange={setSelectedState} disabled={isGenerating}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="State..." />
                      </SelectTrigger>
                      <SelectContent className="max-h-[300px]">
                        {US_STATES.map(s => (
                          <SelectItem key={s.code} value={s.code}>{s.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Client Selector (Optional) */}
                <ClientSelector userId={user.id} value={selectedClientId} onValueChange={setSelectedClientId} disabled={isGenerating} label="Link to Client" />
                {clientDocCount > 0 && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-violet-500/10 border border-violet-500/20 text-sm">
                    <FileText className="w-4 h-4 text-violet-400 flex-shrink-0" />
                    <span className="text-violet-300">
                      <strong>{clientDocCount}</strong> CRM document{clientDocCount !== 1 ? 's' : ''} will be analyzed by Prometheus
                    </span>
                  </div>
                )}
                {/* Step 3: EagleView Upload (Optional) */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground flex items-center gap-2">
                    <Eye className="w-4 h-4 text-muted-foreground" />
                    Step 3 — Upload EagleView <span className="text-xs text-muted-foreground font-normal">(Optional)</span>
                  </label>
                  {eagleViewData ? (
                    <div className="rounded-lg border border-green-300 bg-green-50 dark:bg-green-950/30 dark:border-green-800 p-4 space-y-2">
                      <div className="flex items-center gap-2 text-sm font-medium text-green-700 dark:text-green-400">
                        <CheckCircle2 className="w-4 h-4" />
                        EagleView Loaded — Measurements will verify supplement quantities
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-muted-foreground">
                        <div>Roof: <span className="font-mono font-semibold text-foreground">{eagleViewData.roofSquares} SQ</span></div>
                        <div>Area: <span className="font-mono font-semibold text-foreground">{eagleViewData.totalArea} SF</span></div>
                        <div>Pitch: <span className="font-mono font-semibold text-foreground">{eagleViewData.predominantPitch}</span></div>
                        <div>Ridges: <span className="font-mono font-semibold text-foreground">{eagleViewData.ridgesLF} LF</span></div>
                        <div>Hips: <span className="font-mono font-semibold text-foreground">{eagleViewData.hipsLF} LF</span></div>
                        <div>Eaves: <span className="font-mono font-semibold text-foreground">{eagleViewData.eavesLF} LF</span></div>
                        <div>Rakes: <span className="font-mono font-semibold text-foreground">{eagleViewData.rakesLF} LF</span></div>
                        <div>Stories: <span className="font-mono font-semibold text-foreground">{eagleViewData.stories}</span></div>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => setEagleViewData(null)} className="text-xs mt-1">
                        Remove EagleView
                      </Button>
                    </div>
                  ) : (
                    <div
                      className={`relative rounded-lg border-2 border-dashed p-6 text-center transition-colors ${
                        eagleViewDragOver ? 'bg-primary/10 border-primary' : 'border-muted-foreground/25 bg-muted/30 hover:bg-muted/50'
                      }`}
                      onDragOver={(e) => { e.preventDefault(); setEagleViewDragOver(true); }}
                      onDragLeave={() => setEagleViewDragOver(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setEagleViewDragOver(false);
                        const file = e.dataTransfer.files[0];
                        if (file) handleEagleViewFile(file);
                      }}
                    >
                      {isProcessingEagleView ? (
                        <LoadingSpinner size="md" text="Parsing EagleView PDF..." />
                      ) : (
                        <>
                          <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                          <p className="text-sm text-muted-foreground mb-2">Drag & drop EagleView PDF to verify roof measurements</p>
                          <p className="text-xs text-muted-foreground">Quantities will only be adjusted <strong>upward</strong> — never reduced</p>
                          <input type="file" accept=".pdf" onChange={(e) => { const file = e.target.files?.[0]; if (file) handleEagleViewFile(file); }} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Step 4: Photo/Document Upload (Optional) */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground flex items-center gap-2">
                    <Camera className="w-4 h-4 text-muted-foreground" />
                    Step 4 — Upload Photos/Documents <span className="text-xs text-muted-foreground font-normal">(Optional)</span>
                  </label>
                  {uploadedPhotos.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-2">
                      {uploadedPhotos.map((file, i) => (
                        <div key={i} className="flex items-center gap-1.5 bg-muted rounded-md px-2 py-1 text-xs">
                          {file.type.startsWith('image/') ? (
                            <Camera className="w-3 h-3 text-primary" />
                          ) : (
                            <FileText className="w-3 h-3 text-destructive" />
                          )}
                          <span className="truncate max-w-[120px]">{file.name}</span>
                          <button onClick={() => setUploadedPhotos(prev => prev.filter((_, idx) => idx !== i))} className="ml-1 hover:text-destructive">
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <div
                    className={`relative rounded-lg border-2 border-dashed p-4 text-center transition-colors ${
                      photoDragOver ? 'bg-primary/10 border-primary' : 'border-muted-foreground/25 bg-muted/30 hover:bg-muted/50'
                    }`}
                    onDragOver={(e) => { e.preventDefault(); setPhotoDragOver(true); }}
                    onDragLeave={() => setPhotoDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setPhotoDragOver(false);
                      const files = Array.from(e.dataTransfer.files).filter(
                        f => f.type.startsWith('image/') || f.type === 'application/pdf'
                      );
                      setUploadedPhotos(prev => [...prev, ...files]);
                    }}
                  >
                    <Camera className="h-6 w-6 mx-auto mb-1 text-muted-foreground" />
                    <p className="text-xs text-muted-foreground mb-1">Drag & drop damage photos, scope sheets, or PDFs</p>
                    <p className="text-[10px] text-muted-foreground">AI will analyze images for missed scope items</p>
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp,.pdf"
                      multiple
                      onChange={(e) => {
                        const files = Array.from(e.target.files || []);
                        setUploadedPhotos(prev => [...prev, ...files]);
                      }}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                  </div>
                </div>
                {/* Notes */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground flex items-center gap-2">
                    <StickyNote className="w-4 h-4 text-muted-foreground" />
                    Notes & Directives <span className="text-xs text-muted-foreground font-normal">(Optional)</span>
                  </label>
                  <Textarea
                    placeholder="Add notes or specific directives for Prometheus before generation... e.g. 'Focus on roofing trades' or 'Include ice & water shield'"
                    value={supplementNotes}
                    onChange={e => setSupplementNotes(e.target.value)}
                    disabled={isGenerating}
                    rows={3}
                    className="resize-none text-sm"
                  />
                </div>
                <Button onClick={handleGenerate} disabled={isGenerating || !selectedJobId || !selectedCarrier} className="w-full h-12 text-base font-semibold" variant="default">
                  {isGenerating ? (
                    <div className="flex items-center gap-3">
                      <LoadingSpinner size="sm" />
                      <AnimatePresence mode="wait">
                        <motion.span key={loadingMsgIdx} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3 }}>
                          {LOADING_MESSAGES[loadingMsgIdx]}
                        </motion.span>
                      </AnimatePresence>
                    </div>
                  ) : (
                    <><Zap className="w-5 h-5 mr-2" />Generate Supplement</>
                  )}
                </Button>
              </CardContent>
            </Card>

            <div className="flex items-center gap-2 justify-center text-xs text-muted-foreground">
              <Shield className="w-3.5 h-3.5" />
              <span>RCV Failsafe Active — Prometheus will never recommend changes that lower the estimate total</span>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Summary Card */}
            <Card className="border-primary/30 bg-gradient-to-br from-card to-primary/5">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <DollarSign className="w-5 h-5 text-primary" />
                  Supplement Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Original Estimate</p>
                    <p className="text-xl font-bold text-foreground">
                      ${(failsafeReport?.original_total || result.input_summary?.total_paid || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Supplement Value</p>
                    <p className="text-xl font-bold text-primary">
                      +${(result.total_supplement_value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">New Combined Total</p>
                    <p className="text-xl font-bold text-green-600">
                      ${(failsafeReport?.new_combined_total || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Carrier</p>
                    <p className="text-lg font-semibold text-foreground">{result.carrier}</p>
                  </div>
                </div>

                {failsafeReport && failsafeReport.items_removed > 0 && (
                  <div className="bg-amber-50 dark:bg-amber-950/30 rounded-lg p-3 border border-amber-300 dark:border-amber-800 mb-3">
                    <div className="flex items-start gap-2">
                      <Shield className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs font-medium text-amber-700 dark:text-amber-400 mb-1">
                          RCV Failsafe: {failsafeReport.items_removed} item{failsafeReport.items_removed > 1 ? 's' : ''} filtered out
                        </p>
                        {failsafeReport.removed_details.map((detail, i) => (
                          <p key={i} className="text-xs text-amber-600 dark:text-amber-500">{detail}</p>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {result.input_summary?.eagleview_used && (
                  <div className="bg-blue-50 dark:bg-blue-950/30 rounded-lg p-3 border border-blue-300 dark:border-blue-800 mb-3">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-blue-600" />
                      <p className="text-xs font-medium text-blue-700 dark:text-blue-400">Measurements verified with EagleView data</p>
                    </div>
                  </div>
                )}

                {result.justification_language?.strategy && (
                  <div className="bg-muted/50 rounded-lg p-3 border border-border">
                    <div className="flex items-start gap-2">
                      <Lightbulb className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs font-medium text-foreground mb-1">Carrier Strategy Notes</p>
                        <p className="text-sm text-muted-foreground">{result.justification_language.strategy}</p>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* UPPA Flags */}
            {result.justification_language?.uppa_flags && result.justification_language.uppa_flags.length > 0 && (
              <Card className="border-destructive/40 bg-destructive/5">
                <CardContent className="pt-4">
                  <div className="flex items-center gap-2 mb-3">
                    <AlertTriangle className="w-5 h-5 text-destructive" />
                    <h3 className="font-semibold text-destructive">UPPA Risk Flags</h3>
                  </div>
                  <div className="space-y-2">
                    {result.justification_language.uppa_flags.map((flag, i) => (
                      <div key={i} className="flex items-start gap-2 text-sm text-destructive/80 bg-destructive/10 rounded-md p-2.5 border border-destructive/20">
                        <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                        <span>{flag}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Original Items Table */}
            {result.line_items?.original_items && result.line_items.original_items.length > 0 && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <FileText className="w-4 h-4 text-green-600" />
                    Original Estimate Items ({result.line_items.original_items.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="border border-border rounded-lg overflow-auto max-h-[35vh]">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="sticky top-0 bg-muted">Item</TableHead>
                          <TableHead className="sticky top-0 bg-muted">Trade</TableHead>
                          <TableHead className="sticky top-0 bg-muted text-right">Qty</TableHead>
                          <TableHead className="sticky top-0 bg-muted">Unit</TableHead>
                          <TableHead className="sticky top-0 bg-muted text-right">Unit Price</TableHead>
                          <TableHead className="sticky top-0 bg-muted text-right">Total</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {result.line_items.original_items.map((item, idx) => (
                          <TableRow key={idx}>
                            <TableCell className="font-medium text-sm max-w-[200px]">
                              <div className="truncate" title={item.item_name}>{item.item_name}</div>
                            </TableCell>
                            <TableCell>
                              <span className="px-2 py-0.5 rounded-full text-xs font-medium border" style={getTradeColor(item.trade_category)}>{item.trade_category}</span>
                            </TableCell>
                            <TableCell className="text-right font-mono text-sm">{item.quantity}</TableCell>
                            <TableCell className="text-sm">{item.unit}</TableCell>
                            <TableCell className="text-right font-mono text-sm">${item.unit_price.toFixed(2)}</TableCell>
                            <TableCell className="text-right font-mono text-sm font-semibold">${item.total.toFixed(2)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Supplement Items Table */}
            {result.line_items?.supplement_items && result.line_items.supplement_items.length > 0 && (
              <Card className="border-primary/20">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Zap className="w-4 h-4 text-primary" />
                      Supplement Items ({result.line_items.supplement_items.length})
                    </CardTitle>
                    <PrometheusItemManager catalogItems={catalogItems} onAddItem={handleAddSupplementItem} />
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="border border-border rounded-lg overflow-auto max-h-[50vh]">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="sticky top-0 bg-muted">Item</TableHead>
                          <TableHead className="sticky top-0 bg-muted">Trade</TableHead>
                          <TableHead className="sticky top-0 bg-muted text-right">Qty</TableHead>
                          <TableHead className="sticky top-0 bg-muted">Unit</TableHead>
                          <TableHead className="sticky top-0 bg-muted text-right">Unit Price</TableHead>
                          <TableHead className="sticky top-0 bg-muted text-right">Total</TableHead>
                          <TableHead className="sticky top-0 bg-muted">Justification</TableHead>
                          <TableHead className="sticky top-0 bg-muted w-10"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {result.line_items.supplement_items.map((item, idx) => (
                          <TableRow key={idx}>
                            <TableCell className="font-medium max-w-[200px]">
                              <div className="truncate" title={item.item_name}>{item.item_name}</div>
                              {item.xactimate_code && (
                                <span className="text-[10px] text-muted-foreground font-mono block">{item.xactimate_code}</span>
                              )}
                            </TableCell>
                            <TableCell>
                              <span className="px-2 py-0.5 rounded-full text-xs font-medium border" style={getTradeColor(item.trade_category)}>{item.trade_category}</span>
                            </TableCell>
                            <TableCell className="text-right font-mono text-sm">{item.quantity}</TableCell>
                            <TableCell className="text-sm">{item.unit}</TableCell>
                            <TableCell className="text-right font-mono text-sm">${item.unit_price.toFixed(2)}</TableCell>
                            <TableCell className="text-right font-mono text-sm font-semibold">${item.total.toFixed(2)}</TableCell>
                            <TableCell className="text-xs text-muted-foreground max-w-[250px]">
                              <div className="line-clamp-3" title={item.justification}>{item.justification}</div>
                            </TableCell>
                            <TableCell>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => handleDeleteSupplementItem(idx)}>
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Notes Section */}
            {result && (
              <Card className="border-border">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <StickyNote className="w-4 h-4 text-primary" />
                    Supplement Notes
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Textarea
                    placeholder="Add notes about this supplement..."
                    value={supplementNotes}
                    onChange={async (e) => {
                      setSupplementNotes(e.target.value);
                    }}
                    onBlur={async () => {
                      if (result?.id) {
                        await supabase.from('atlantis_supplements').update({ notes: supplementNotes || null } as never).eq('id', result.id);
                      }
                    }}
                    rows={3}
                    className="resize-none text-sm"
                  />
                </CardContent>
              </Card>
            )}

            {/* Revision Chat — feedback, bid uploads */}
            <AtlantisRevisionChat
              supplementId={result.id}
              onRevisionApplied={handleRevisionApplied}
            />

            {/* CRM Client Prompt */}
            <CrmClientPrompt
              open={showCrmPrompt}
              onOpenChange={setShowCrmPrompt}
              userId={user.id}
              companyId={userCompanyId}
              prefillData={{
                customerName: result.input_summary?.customer_name,
                customerAddress: result.input_summary?.address,
                insuranceCarrier: result.carrier,
              }}
              onClientCreated={handleCrmClientCreated}
              onSkip={() => setShowCrmPrompt(false)}
              moduleName="Prometheus"
            />

            {/* Action Buttons */}
            <div className="flex gap-3 justify-center flex-wrap">
              <Button variant="default" onClick={handleExportPdf}>
                <Download className="w-4 h-4 mr-2" />
                Export Combined PDF
              </Button>
              <Button variant="outline" onClick={handleReset}>
                <RotateCcw className="w-4 h-4 mr-2" />
                Start New Supplement
              </Button>
            </div>
          </div>
        )}
      </>
    );
  }
};
