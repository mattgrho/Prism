import { useState, useRef } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Send, Paperclip, X, FileText, Image as ImageIcon, Loader2 } from 'lucide-react';
import { KronosAttachment, KronosMode } from '@/types/kronos';
import { useToast } from '@/hooks/use-toast';
import { extractTextFromPDF, isPDF } from '@/lib/pdfExtractor';

interface KronosChatInputProps {
  onSendMessage: (content: string, attachments: KronosAttachment[]) => void;
  isLoading: boolean;
  mode: KronosMode;
}

export const KronosChatInput = ({ onSendMessage, isLoading, mode }: KronosChatInputProps) => {
  const [message, setMessage] = useState('');
  const [attachments, setAttachments] = useState<KronosAttachment[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    setIsProcessing(true);

    for (const file of Array.from(files)) {
      const isPdfFile = isPDF(file);
      const isImage = file.type.startsWith('image/');
      
      if (!isPdfFile && !isImage) {
        toast({
          title: "Invalid file type",
          description: "Please upload PDF or image files only.",
          variant: "destructive"
        });
        continue;
      }

      // For coverage mode, only allow images
      if (mode === 'coverage' && !isImage) {
        toast({
          title: "Images only",
          description: "Coverage mode requires image uploads for damage analysis.",
          variant: "destructive"
        });
        continue;
      }

      try {
        if (isPdfFile) {
          // Extract text from PDF
          const result = await extractTextFromPDF(file);
          
          // Also get base64 for storage
          const base64 = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.readAsDataURL(file);
          });

          const newAttachment: KronosAttachment = {
            id: crypto.randomUUID(),
            type: 'pdf',
            name: file.name,
            base64,
            extractedText: result.success ? result.text : undefined
          };

          if (!result.success) {
            toast({
              title: "PDF extraction warning",
              description: `Could not extract text from ${file.name}. The AI will have limited context.`,
              variant: "destructive"
            });
          }

          setAttachments(prev => [...prev, newAttachment]);
        } else {
          // Handle image files
          const base64 = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.readAsDataURL(file);
          });

          const newAttachment: KronosAttachment = {
            id: crypto.randomUUID(),
            type: 'image',
            name: file.name,
            base64
          };
          setAttachments(prev => [...prev, newAttachment]);
        }
      } catch (error) {
        console.error('Error processing file:', error);
        toast({
          title: "File processing error",
          description: `Could not process ${file.name}. Please try again.`,
          variant: "destructive"
        });
      }
    }

    setIsProcessing(false);

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeAttachment = (id: string) => {
    setAttachments(prev => prev.filter(a => a.id !== id));
  };

  const handleSend = () => {
    if (!message.trim() && attachments.length === 0) return;
    onSendMessage(message, attachments);
    setMessage('');
    setAttachments([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const acceptedTypes = mode === 'coverage' ? 'image/*' : 'application/pdf,image/*';
  const placeholderText = mode === 'coverage' 
    ? 'Describe the damage or ask about coverage...'
    : 'Type your supplement, question, or response...';

  const isInputDisabled = isLoading || isProcessing;

  return (
    <div className="border-t border-border bg-card p-4">
      {/* Attachments preview */}
      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-3">
          {attachments.map((attachment) => (
            <div 
              key={attachment.id}
              className="flex items-center gap-2 px-3 py-1.5 bg-secondary border border-border rounded-md text-xs group"
            >
              {attachment.type === 'pdf' ? (
                <FileText className="w-3.5 h-3.5 text-primary" />
              ) : (
                <ImageIcon className="w-3.5 h-3.5 text-primary" />
              )}
              <span className="text-foreground truncate max-w-[150px]">{attachment.name}</span>
              {attachment.type === 'pdf' && attachment.extractedText && (
                <span className="text-muted-foreground text-[10px]">({Math.round(attachment.extractedText.length / 1000)}k chars)</span>
              )}
              <button 
                onClick={() => removeAttachment(attachment.id)}
                className="text-muted-foreground hover:text-destructive transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
      
      {/* Processing indicator */}
      {isProcessing && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
          <Loader2 className="w-3 h-3 animate-spin" />
          <span>Extracting PDF text...</span>
        </div>
      )}
      
      {/* Input area */}
      <div className="flex gap-3 items-end">
        <input
          ref={fileInputRef}
          type="file"
          accept={acceptedTypes}
          multiple
          onChange={handleFileSelect}
          className="hidden"
        />
        <Button
          variant="outline"
          size="icon"
          onClick={() => fileInputRef.current?.click()}
          disabled={isInputDisabled}
          className="flex-shrink-0 border-border bg-secondary hover:bg-secondary/80 hover:border-primary/50"
        >
          <Paperclip className="w-4 h-4" />
        </Button>
        
        <Textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholderText}
          disabled={isInputDisabled}
          className="min-h-[60px] max-h-[150px] resize-none"
        />
        
        <Button
          onClick={handleSend}
          disabled={isInputDisabled || (!message.trim() && attachments.length === 0)}
          className="flex-shrink-0 bg-primary hover:bg-primary/90 text-primary-foreground"
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
        </Button>
      </div>
      
      <p className="text-xs text-muted-foreground mt-2">
        Press Enter to send, Shift+Enter for new line
      </p>
    </div>
  );
};
