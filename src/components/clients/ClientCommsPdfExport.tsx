import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { FileDown } from 'lucide-react';
import { toast } from 'sonner';
import { getCarrierById } from '@/lib/insuranceCarriers';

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

interface ClientCommsPdfExportProps {
  clientName: string;
  kratosSessions: KronosSessionWithMessages[];
  prometheusEntries: PrometheusEntry[];
}

const escapeHtml = (str: string) =>
  str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br/>');

export const ClientCommsPdfExport = ({
  clientName,
  kratosSessions,
  prometheusEntries,
}: ClientCommsPdfExportProps) => {
  const [exporting, setExporting] = useState(false);

  const handleExport = () => {
    if (kratosSessions.length === 0 && prometheusEntries.length === 0) {
      toast.error('No communications to export');
      return;
    }

    setExporting(true);

    // Pre-open window for Safari compatibility
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toast.error('Please allow popups to export PDF');
      setExporting(false);
      return;
    }

    try {
      const now = new Date();
      const dateStr = now.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

      let kratosHtml = '';
      if (kratosSessions.length > 0) {
        kratosHtml += `<div class="section-header">KRATOS GPT SESSIONS (${kratosSessions.length})</div>`;
        for (const session of kratosSessions) {
          const carrierInfo = getCarrierById(session.carrier);
          const carrierName = carrierInfo?.name || session.carrier;
          const sessionDate = new Date(session.created_at).toLocaleDateString('en-US', {
            month: 'short', day: 'numeric', year: 'numeric',
          });
          const sessionTime = new Date(session.created_at).toLocaleTimeString('en-US', {
            hour: 'numeric', minute: '2-digit',
          });

          kratosHtml += `
            <div class="session-card">
              <div class="session-header">
                <span class="session-carrier">${escapeHtml(carrierName)}</span>
                <span class="session-badge">${escapeHtml(session.mode)}</span>
                <span class="session-meta">${sessionDate} at ${sessionTime} &bull; ${session.messages.length} messages</span>
              </div>
              <div class="messages">
          `;

          for (const msg of session.messages) {
            const timeStr = new Date(msg.created_at).toLocaleTimeString('en-US', {
              hour: 'numeric', minute: '2-digit',
            });
            const isUser = msg.role === 'user';
            kratosHtml += `
              <div class="message ${isUser ? 'message-user' : 'message-ai'}">
                <div class="message-header">
                  <span class="message-role">${isUser ? 'YOU' : 'KRATOS GPT'}</span>
                  <span class="message-time">${timeStr}</span>
                </div>
                <div class="message-content">${escapeHtml(msg.content)}</div>
              </div>
            `;
          }

          if (session.messages.length === 0) {
            kratosHtml += `<div class="empty-note">No messages in this session</div>`;
          }

          kratosHtml += `</div></div>`;
        }
      }

      let prometheusHtml = '';
      if (prometheusEntries.length > 0) {
        prometheusHtml += `<div class="section-header" style="margin-top:24px;">PROMETHEUS NOTES &amp; JUSTIFICATIONS (${prometheusEntries.length})</div>`;
        for (const entry of prometheusEntries) {
          const entryDate = new Date(entry.created_at).toLocaleDateString('en-US', {
            month: 'short', day: 'numeric', year: 'numeric',
          });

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

          prometheusHtml += `
            <div class="prometheus-card">
              <div class="prometheus-header">
                <span class="prometheus-carrier">${escapeHtml(entry.carrier || 'Unknown Carrier')} Supplement</span>
                ${entry.status ? `<span class="session-badge">${escapeHtml(entry.status)}</span>` : ''}
                <span class="session-meta">${entryDate}</span>
              </div>
          `;

          if (entry.total_supplement_value != null && entry.total_supplement_value > 0) {
            prometheusHtml += `<div class="rcv-value">RCV Increase: $${entry.total_supplement_value.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>`;
          }

          if (entry.notes) {
            prometheusHtml += `
              <div class="notes-block">
                <div class="notes-label">NOTES</div>
                <div class="notes-content">${escapeHtml(entry.notes)}</div>
              </div>
            `;
          }

          if (justifications.length > 0) {
            prometheusHtml += `<div class="justification-block"><div class="notes-label">AI JUSTIFICATIONS</div>`;
            for (const j of justifications) {
              prometheusHtml += `<div class="justification-item">${escapeHtml(j)}</div>`;
            }
            prometheusHtml += `</div>`;
          }

          if (!entry.notes && justifications.length === 0) {
            prometheusHtml += `<div class="empty-note">No notes or justifications recorded</div>`;
          }

          prometheusHtml += `</div>`;
        }
      }

      const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Communications Report — ${escapeHtml(clientName)}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800&display=swap');
  * { margin:0; padding:0; box-sizing:border-box; }
  body { font-family:'Montserrat',sans-serif; color:#1a1a2e; background:#fff; padding:40px; font-size:11px; line-height:1.5; }
  .report-header { text-align:center; margin-bottom:32px; padding-bottom:20px; border-bottom:3px solid #f97316; }
  .report-title { font-size:22px; font-weight:800; letter-spacing:2px; color:#1a1a2e; text-transform:uppercase; }
  .report-subtitle { font-size:13px; color:#64748b; margin-top:4px; }
  .client-name { font-size:16px; font-weight:700; color:#f97316; margin-top:8px; }
  .section-header { font-size:12px; font-weight:700; letter-spacing:1.5px; color:#1a1a2e; padding:8px 0; border-bottom:2px solid #e2e8f0; margin-bottom:12px; }
  .session-card { border:1px solid #e2e8f0; border-radius:8px; margin-bottom:16px; overflow:hidden; page-break-inside:avoid; }
  .session-header { background:#f8fafc; padding:10px 14px; display:flex; align-items:center; gap:10px; flex-wrap:wrap; border-bottom:1px solid #e2e8f0; }
  .session-carrier { font-weight:700; font-size:12px; }
  .session-badge { background:#e2e8f0; color:#475569; font-size:9px; font-weight:700; padding:2px 8px; border-radius:10px; text-transform:uppercase; letter-spacing:0.5px; }
  .session-meta { font-size:10px; color:#94a3b8; }
  .messages { padding:0; }
  .message { padding:10px 14px; border-bottom:1px solid #f1f5f9; }
  .message:last-child { border-bottom:none; }
  .message-ai { background:#f8fafc; }
  .message-header { display:flex; align-items:center; gap:8px; margin-bottom:4px; }
  .message-role { font-size:9px; font-weight:700; letter-spacing:1px; color:#94a3b8; text-transform:uppercase; }
  .message-time { font-size:9px; color:#cbd5e1; }
  .message-content { font-size:11px; color:#334155; white-space:pre-wrap; line-height:1.6; }
  .prometheus-card { border:1px solid #e2e8f0; border-left:3px solid #06b6d4; border-radius:8px; margin-bottom:16px; padding:14px; page-break-inside:avoid; }
  .prometheus-header { display:flex; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:8px; }
  .prometheus-carrier { font-weight:700; font-size:12px; }
  .rcv-value { font-family:monospace; font-weight:700; font-size:12px; color:#f97316; margin-bottom:8px; }
  .notes-block { background:#f8fafc; border-radius:6px; padding:10px; margin-bottom:8px; }
  .notes-label { font-size:9px; font-weight:700; letter-spacing:1px; color:#94a3b8; text-transform:uppercase; margin-bottom:4px; }
  .notes-content { font-size:11px; color:#334155; white-space:pre-wrap; line-height:1.6; }
  .justification-block { background:#ecfeff; border-radius:6px; padding:10px; }
  .justification-item { font-size:11px; color:#334155; line-height:1.6; padding:4px 0 4px 10px; border-left:2px solid #06b6d4; margin-bottom:4px; }
  .empty-note { font-size:10px; color:#94a3b8; font-style:italic; padding:10px 14px; }
  .footer { text-align:center; margin-top:40px; padding-top:16px; border-top:1px solid #e2e8f0; font-size:9px; color:#94a3b8; }
  @media print {
    body { padding:20px; }
    .session-card, .prometheus-card { page-break-inside:avoid; }
  }
</style></head><body>
  <div class="report-header">
    <div class="report-title">Communications Report</div>
    <div class="report-subtitle">Generated ${dateStr}</div>
    <div class="client-name">${escapeHtml(clientName)}</div>
  </div>
  ${kratosHtml}
  ${prometheusHtml}
  <div class="footer">Powered by Prism Intelligence</div>
</body></html>`;

      printWindow.document.write(html);
      printWindow.document.close();

      printWindow.onload = () => {
        setTimeout(() => {
          printWindow.print();
          setExporting(false);
        }, 400);
      };

      toast.success('PDF export ready');
    } catch (err) {
      console.error('PDF export error:', err);
      toast.error('Failed to generate PDF');
      printWindow.close();
      setExporting(false);
    }
  };

  const hasData = kratosSessions.length > 0 || prometheusEntries.length > 0;

  if (!hasData) return null;

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleExport}
      disabled={exporting}
      className="gap-2"
    >
      <FileDown className="w-4 h-4" />
      {exporting ? 'Exporting...' : 'Export PDF'}
    </Button>
  );
};
