import { KronosMessage } from '@/types/kronos';
import { cn } from '@/lib/utils';
import { User, FileText, Image as ImageIcon, AlertTriangle, ShieldAlert } from 'lucide-react';
import { KronosIcon } from './KronosIcon';
import { format } from 'date-fns';

interface KronosChatMessageProps {
  message: KronosMessage;
}

type ComplianceWarning = {
  type: 'uppa' | 'siu';
  label: string;
};

const detectComplianceWarnings = (content: string): ComplianceWarning[] => {
  const warnings: ComplianceWarning[] = [];
  if (content.includes('[UPPA RISK DETECTED]')) {
    warnings.push({ type: 'uppa', label: 'UPPA Risk Detected' });
  }
  if (content.includes('[SIU RISK DETECTED]')) {
    warnings.push({ type: 'siu', label: 'SIU Risk Detected' });
  }
  return warnings;
};

const stripWarningTags = (content: string): string => {
  return content
    .replace(/\[UPPA RISK DETECTED\]\s*/g, '')
    .replace(/\[SIU RISK DETECTED\]\s*/g, '')
    .trim();
};

export const KronosChatMessage = ({ message }: KronosChatMessageProps) => {
  const isUser = message.role === 'user';
  const warnings = !isUser ? detectComplianceWarnings(message.content) : [];
  const displayContent = warnings.length > 0 ? stripWarningTags(message.content) : message.content;

  return (
    <div className={cn("flex gap-4", isUser ? "" : "")}>
      <div className={cn(
        "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0",
        isUser ? "bg-secondary" : "bg-primary"
      )}>
        {isUser ? (
          <User className="w-4 h-4 text-foreground" />
        ) : (
          <KronosIcon size="sm" className="text-primary-foreground" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className={cn(
            "font-semibold text-sm",
            isUser ? "text-foreground" : "text-primary"
          )}>
            {isUser ? 'You' : 'Kratos GPT'}
          </span>
          <span className="text-xs text-muted-foreground">
            {format(new Date(message.timestamp), 'h:mm a')}
          </span>
        </div>

        {/* Compliance warning banners */}
        {warnings.length > 0 && (
          <div className="space-y-2 mb-3">
            {warnings.map((warning) => (
              <div
                key={warning.type}
                className={cn(
                  "flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-semibold",
                  warning.type === 'uppa'
                    ? "bg-amber-500/10 border-amber-500/30 text-amber-400"
                    : "bg-red-500/10 border-red-500/30 text-red-400"
                )}
              >
                {warning.type === 'uppa' ? (
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                ) : (
                  <ShieldAlert className="w-4 h-4 flex-shrink-0" />
                )}
                {warning.label}
              </div>
            ))}
          </div>
        )}

        {/* Attachments */}
        {message.attachments && message.attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-2">
            {message.attachments.map((attachment) => (
              <div
                key={attachment.id}
                className="flex items-center gap-2 px-3 py-1.5 bg-secondary rounded-md text-xs"
              >
                {attachment.type === 'pdf' ? (
                  <FileText className="w-3.5 h-3.5 text-primary" />
                ) : (
                  <ImageIcon className="w-3.5 h-3.5 text-primary" />
                )}
                <span className="text-foreground truncate max-w-[150px]">{attachment.name}</span>
              </div>
            ))}
          </div>
        )}

        {/* Message content */}
        <div className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
          {displayContent}
        </div>
      </div>
    </div>
  );
};
