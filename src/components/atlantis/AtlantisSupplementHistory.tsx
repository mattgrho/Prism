import { useState, useEffect, useCallback } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Download, Trash2, Send, Eye, DollarSign } from 'lucide-react';
import { toast } from 'sonner';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { Json } from '@/integrations/supabase/types';

interface SupplementRecord {
  id: string;
  carrier: string | null;
  status: string | null;
  input_summary: {
    title?: string;
    total_paid?: number;
    customer_name?: string;
    address?: string;
    items_paid?: number;
  } | null;
  line_items: {
    original_items?: Array<Record<string, unknown>>;
    supplement_items?: Array<Record<string, unknown>>;
  } | null;
  justification_language: { strategy?: string; uppa_flags?: string[] } | null;
  total_supplement_value: number | null;
  created_at: string | null;
  updated_at: string | null;
}

interface AtlantisSupplementHistoryProps {
  user: User;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onLoadToView?: (record: any) => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onLoadToPrism?: (record: any) => void;
}

export const AtlantisSupplementHistory = ({ user, onLoadToView, onLoadToPrism }: AtlantisSupplementHistoryProps) => {
  const [records, setRecords] = useState<SupplementRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fetchRecords = useCallback(async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from('atlantis_supplements')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Failed to load supplement history:', error);
      toast.error('Failed to load supplement history');
    } else {
      setRecords((data || []).map(d => ({
        id: d.id,
        carrier: d.carrier,
        status: d.status,
        input_summary: d.input_summary as SupplementRecord['input_summary'],
        line_items: d.line_items as SupplementRecord['line_items'],
        justification_language: d.justification_language as SupplementRecord['justification_language'],
        total_supplement_value: d.total_supplement_value,
        created_at: d.created_at,
        updated_at: d.updated_at,
      })));
    }
    setIsLoading(false);
  }, [user.id]);

  useEffect(() => { fetchRecords(); }, [fetchRecords]);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this supplement record?')) return;
    const { error } = await supabase
      .from('atlantis_supplements')
      .delete()
      .eq('id', id);
    if (error) {
      toast.error('Failed to delete');
    } else {
      setRecords(prev => prev.filter(r => r.id !== id));
      toast.success('Supplement deleted');
    }
  };

  const handleExportPdf = (record: SupplementRecord) => {
    const originalItems = record.line_items?.original_items || [];
    const supplementItems = record.line_items?.supplement_items || [];
    const originalTotal = record.input_summary?.total_paid || 0;
    const supplementTotal = record.total_supplement_value || 0;
    const combinedTotal = originalTotal + supplementTotal;
    const customerName = record.input_summary?.customer_name || 'Homeowner';
    const address = record.input_summary?.address || '';

    const pdfWindow = window.open('', '_blank');
    if (!pdfWindow) {
      toast.error('Popup blocked — please allow popups for PDF export');
      return;
    }

    const buildRows = (items: Array<Record<string, unknown>>, isSupp: boolean) =>
      items.map((item) => `
        <tr style="border-bottom:1px solid #e5e7eb;">
          <td style="padding:6px 8px;font-size:12px;">${item.item_name || ''}${item.xactimate_code ? `<br><span style="font-size:10px;color:#888;font-family:monospace;">${item.xactimate_code}</span>` : ''}</td>
          <td style="padding:6px 8px;font-size:11px;">${item.trade_category || ''}</td>
          <td style="padding:6px 8px;text-align:right;font-size:12px;font-family:monospace;">${item.quantity || 0}</td>
          <td style="padding:6px 8px;font-size:11px;">${item.unit || ''}</td>
          <td style="padding:6px 8px;text-align:right;font-size:12px;font-family:monospace;">$${Number(item.unit_price || 0).toFixed(2)}</td>
          <td style="padding:6px 8px;text-align:right;font-size:12px;font-family:monospace;font-weight:600;">$${Number(item.total || 0).toFixed(2)}</td>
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
    <p style="margin:4px 0 0;color:#666;font-size:13px;">Generated ${record.created_at ? new Date(record.created_at).toLocaleDateString() : ''} • ${record.carrier || ''}</p>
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
<div style="margin-top:24px;border-top:2px solid #0A1628;padding-top:8px;text-align:center;">
  <p style="margin:0;font-size:10px;color:#94a3b8;">Generated by Prometheus — Prism Intelligence © ${new Date().getFullYear()}</p>
</div>
<div class="no-print" style="text-align:center;margin-top:20px;">
  <button onclick="window.print()" style="padding:10px 24px;background:#0A1628;color:white;border:none;border-radius:6px;font-size:14px;cursor:pointer;">Print / Save as PDF</button>
</div>
</body></html>`;

    pdfWindow.document.write(html);
    pdfWindow.document.close();
    toast.success('PDF opened — use Print to save');
  };

  if (isLoading) {
    return <LoadingSpinner size="lg" text="Loading supplement history..." />;
  }

  if (records.length === 0) {
    return (
      <Card className="border-border">
        <CardContent className="pt-6 text-center py-12">
          <DollarSign className="w-12 h-12 mx-auto mb-3 text-muted-foreground/40" />
          <p className="text-muted-foreground text-sm">No saved supplements yet.</p>
          <p className="text-muted-foreground/60 text-xs mt-1">Generate a supplement from the Generate tab to see it here.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">{records.length} saved supplement{records.length !== 1 ? 's' : ''}</p>
      {records.map(record => {
        const originalTotal = record.input_summary?.total_paid || 0;
        const suppTotal = record.total_supplement_value || 0;
        const combined = originalTotal + suppTotal;
        const isExpanded = expandedId === record.id;

        return (
          <Card key={record.id} className="border-border hover:border-primary/30 transition-colors">
            <CardContent className="pt-4 pb-3">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-sm text-foreground truncate">
                      {record.input_summary?.title || record.input_summary?.customer_name || 'Supplement'}
                    </h3>
                    {record.carrier && (
                      <Badge variant="secondary" className="text-[10px]">{record.carrier}</Badge>
                    )}
                    <Badge variant={record.status === 'completed' ? 'default' : 'outline'} className="text-[10px]">
                      {record.status || 'generated'}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                    <span>{record.created_at ? new Date(record.created_at).toLocaleDateString() : ''}</span>
                    <span className="font-mono text-green-600">+${suppTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                    <span className="font-mono font-semibold text-foreground">${combined.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Button variant="ghost" size="sm" onClick={() => setExpandedId(isExpanded ? null : record.id)} title="Preview details">
                    <Eye className="w-3.5 h-3.5" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleExportPdf(record)} title="Re-export PDF">
                    <Download className="w-3.5 h-3.5" />
                  </Button>
                  {onLoadToView && (
                    <Button variant="ghost" size="sm" onClick={() => onLoadToView(record)} title="Load into Prometheus view">
                      <Eye className="w-3.5 h-3.5 text-primary" />
                    </Button>
                  )}
                  {onLoadToPrism && (
                    <Button variant="ghost" size="sm" onClick={() => onLoadToPrism(record)} title="Load into Prism as context">
                      <Send className="w-3.5 h-3.5 text-blue-500" />
                    </Button>
                  )}
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(record.id)} title="Delete">
                    <Trash2 className="w-3.5 h-3.5 text-destructive" />
                  </Button>
                </div>
              </div>

              {isExpanded && (
                <div className="mt-3 border-t border-border pt-3 space-y-3">
                  {record.input_summary?.address && (
                    <p className="text-xs text-muted-foreground">{record.input_summary.address}</p>
                  )}
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="bg-muted/50 rounded-lg p-2">
                      <p className="text-[10px] text-muted-foreground">Original</p>
                      <p className="font-mono font-semibold text-sm">${originalTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
                    </div>
                    <div className="bg-primary/10 rounded-lg p-2">
                      <p className="text-[10px] text-muted-foreground">Supplement</p>
                      <p className="font-mono font-semibold text-sm text-primary">+${suppTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
                    </div>
                    <div className="bg-green-500/10 rounded-lg p-2">
                      <p className="text-[10px] text-muted-foreground">Combined</p>
                      <p className="font-mono font-semibold text-sm text-green-600">${combined.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
                    </div>
                  </div>

                  {record.line_items?.supplement_items && record.line_items.supplement_items.length > 0 && (
                    <div className="border border-border rounded-lg overflow-auto max-h-[200px]">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="text-xs">Item</TableHead>
                            <TableHead className="text-xs">Trade</TableHead>
                            <TableHead className="text-xs text-right">Total</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {record.line_items.supplement_items.map((item, idx) => (
                            <TableRow key={idx}>
                              <TableCell className="text-xs py-1.5">{String(item.item_name || '')}</TableCell>
                              <TableCell className="text-xs py-1.5">{String(item.trade_category || '')}</TableCell>
                              <TableCell className="text-xs py-1.5 text-right font-mono">${Number(item.total || 0).toFixed(2)}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}

                  {record.justification_language?.strategy && (
                    <p className="text-xs text-muted-foreground italic">{record.justification_language.strategy}</p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
};
