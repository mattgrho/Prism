import { useState, useRef } from 'react';
import { JobData, GroupedTrade, TRADE_CATEGORIES, safeNum, EG_PRIMARY_PURPLE, EG_ACCENT_VIOLET, TradeCategory, MaterialItem, TRADE_COLORS } from '@/lib/constants';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Loader2, Upload, FileText, Image, X, Plus, MinusCircle, PlusCircle, RotateCcw, Pencil, Save, Trash2, Building2, User, Star } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { extractTextFromPDF, isPDF, getPDFPageCount } from '@/lib/pdfExtractor';
import { Checkbox } from '@/components/ui/checkbox';
import { useScopeSummaryTemplates, ScopeSummaryTemplate } from '@/hooks/useScopeSummaryTemplates';
import { DraggableLineItemsTable } from './DraggableLineItemsTable';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface JobParserProps {
  jobData: JobData;
  updateJobData: (data: JobData) => void;
  adjustedRCVTotal: number;
  firstPaymentDue: number;
  adjustedACVTotal: number;
  acvMinusDeductible: number;
  deductible: number;
  groupedMaterials: Record<string, GroupedTrade>;
  scopeSummary: string;
  onScopeSummaryChange: (summary: string) => void;
  onResetScopeSummary: () => void;
  userId: string;
  companyId?: string | null;
  customTrades?: Array<{ id: string; name: string; color_bg: string; color_text: string; color_border: string }>;
}

const ACCEPTED_FILE_TYPES = {
  'application/pdf': 'pdf',
  'image/jpeg': 'image',
  'image/jpg': 'image',
  'image/png': 'image',
  'image/webp': 'image',
};

interface QueuedFile {
  id: string;
  file: File;
  status: 'pending' | 'processing' | 'done' | 'error';
  preview?: string;
  pdfPageCount?: number; // For PDFs, store the page count
}

export const JobParser = ({
  jobData,
  updateJobData,
  adjustedRCVTotal,
  firstPaymentDue,
  adjustedACVTotal,
  acvMinusDeductible,
  deductible,
  groupedMaterials,
  scopeSummary,
  onScopeSummaryChange,
  onResetScopeSummary,
  userId,
  companyId,
  customTrades = []
}: JobParserProps) => {
  const [isParsing, setIsParsing] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [status, setStatus] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [queuedFiles, setQueuedFiles] = useState<QueuedFile[]>([]);
  const [extractionProgress, setExtractionProgress] = useState({ current: 0, total: 0, currentPage: 0, totalPagesInFile: 0 });
  const [parseProgress, setParseProgress] = useState({ elapsedSeconds: 0, estimatedTotal: 0 });
  const parseTimerRef = useRef<NodeJS.Timeout | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Template management state
  const [showSaveTemplateDialog, setShowSaveTemplateDialog] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [saveAsCompanyTemplate, setSaveAsCompanyTemplate] = useState(false);
  
  const { templates, defaultTemplateId, isLoading: templatesLoading, isAdmin, saveTemplate, deleteTemplate, setAsDefault } = useScopeSummaryTemplates(userId, companyId);

  const createPreview = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      } else {
        resolve(''); // No preview for PDFs
      }
    });
  };

  const processFile = async (file: File, onPdfProgress?: (current: number, total: number) => void): Promise<string> => {
    const fileType = ACCEPTED_FILE_TYPES[file.type as keyof typeof ACCEPTED_FILE_TYPES];
    
    if (!fileType) {
      throw new Error('Invalid file type');
    }

    // Helper to convert file to base64
    const fileToBase64 = async (f: File): Promise<string> => {
      const arrayBuffer = await f.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      let binary = '';
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      return btoa(binary);
    };

    // For PDFs: Try client-side extraction first, fallback to server OCR
    if (isPDF(file)) {
      console.log(`Processing PDF: ${file.name}`);
      const result = await extractTextFromPDF(file, onPdfProgress);
      
      if (result.success && result.text.length > 100) {
        console.log(`PDF extraction complete: ${result.pageCount} pages, ${result.text.length} characters`);
        return result.text;
      }
      
      // Client-side extraction failed (scanned/image-based PDF) - use server OCR
      console.log(`Client-side PDF extraction failed, using server OCR for: ${file.name}`);
      toast.info('Scanned PDF detected - using AI vision to extract text...');
      
      const base64 = await fileToBase64(file);
      const { data, error } = await supabase.functions.invoke('extract-pdf-text', {
        body: { pdfBase64: base64 }
      });

      if (error) throw error;

      if (data?.success && data?.text) {
        console.log(`Server OCR complete: ${data.characterCount} characters extracted`);
        return data.text;
      } else {
        throw new Error(data?.error || 'Failed to extract text from scanned PDF');
      }
    }

    // For images: Use edge function OCR
    console.log(`Processing image: ${file.name}`);
    const base64 = await fileToBase64(file);

    const { data, error } = await supabase.functions.invoke('extract-pdf-text', {
      body: { imageBase64: base64, mimeType: file.type }
    });

    if (error) throw error;

    if (data?.success && data?.text) {
      return data.text;
    } else {
      throw new Error(data?.error || 'Failed to extract text from image');
    }
  };

  const addFilesToQueue = async (files: FileList | File[]) => {
    const validFiles: QueuedFile[] = [];
    
    for (const file of Array.from(files)) {
      const fileType = ACCEPTED_FILE_TYPES[file.type as keyof typeof ACCEPTED_FILE_TYPES];
      
      if (!fileType) {
        toast.error(`${file.name}: Invalid file type. Use PDF, JPG, PNG, or WebP`);
        continue;
      }

      if (file.size > 10 * 1024 * 1024) {
        toast.error(`${file.name}: File size must be less than 10MB`);
        continue;
      }

      const preview = await createPreview(file);
      
      // For PDFs, get page count immediately
      let pdfPageCount: number | undefined;
      if (isPDF(file)) {
        const pageCountResult = await getPDFPageCount(file);
        if (pageCountResult.success) {
          pdfPageCount = pageCountResult.pageCount;
        }
      }
      
      validFiles.push({
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        file,
        status: 'pending',
        preview,
        pdfPageCount
      });
    }

    if (validFiles.length > 0) {
      setQueuedFiles(prev => [...prev, ...validFiles]);
      const totalPdfPages = validFiles.reduce((sum, f) => sum + (f.pdfPageCount || 0), 0);
      const pdfCount = validFiles.filter(f => f.pdfPageCount).length;
      if (pdfCount > 0) {
        toast.success(`Added ${validFiles.length} file(s) • ${totalPdfPages} PDF pages detected`);
      } else {
        toast.success(`Added ${validFiles.length} file(s) to queue`);
      }
    }
  };

  const removeFromQueue = (id: string) => {
    setQueuedFiles(prev => prev.filter(f => f.id !== id));
  };

  const processQueue = async (autoParse: boolean = false) => {
    if (queuedFiles.length === 0) {
      toast.error('No files in queue. Add files first.');
      return;
    }

    setIsExtracting(true);
    setExtractionProgress({ current: 0, total: queuedFiles.length, currentPage: 0, totalPagesInFile: 0 });
    const extractedTexts: string[] = [];
    let successCount = 0;

    for (let i = 0; i < queuedFiles.length; i++) {
      const qf = queuedFiles[i];
      const isPdfFile = isPDF(qf.file);
      
      setExtractionProgress({ 
        current: i + 1, 
        total: queuedFiles.length,
        currentPage: 0,
        totalPagesInFile: qf.pdfPageCount || 0
      });
      
      if (isPdfFile && qf.pdfPageCount) {
        setStatus(`Extracting file ${i + 1}/${queuedFiles.length}: ${qf.file.name} (${qf.pdfPageCount} pages)`);
      } else {
        setStatus(`Extracting file ${i + 1}/${queuedFiles.length}: ${qf.file.name}`);
      }

      setQueuedFiles(prev => prev.map(f => 
        f.id === qf.id ? { ...f, status: 'processing' as const } : f
      ));

      try {
        const onPdfProgress = isPdfFile ? (currentPage: number, totalPages: number) => {
          setExtractionProgress(prev => ({
            ...prev,
            currentPage,
            totalPagesInFile: totalPages
          }));
          setStatus(`File ${i + 1}/${queuedFiles.length}: Extracting page ${currentPage}/${totalPages} from ${qf.file.name}`);
        } : undefined;
        
        const text = await processFile(qf.file, onPdfProgress);
        extractedTexts.push(`--- File ${i + 1} (${qf.file.name}) ---\n${text}`);
        successCount++;
        
        setQueuedFiles(prev => prev.map(f => 
          f.id === qf.id ? { ...f, status: 'done' as const } : f
        ));
      } catch (error: any) {
        console.error(`Error processing ${qf.file.name}:`, error);
        setQueuedFiles(prev => prev.map(f => 
          f.id === qf.id ? { ...f, status: 'error' as const } : f
        ));
        toast.error(`${qf.file.name}: ${error.message}`);
      }
    }

    if (extractedTexts.length > 0) {
      const combinedText = extractedTexts.join('\n\n');
      
      console.log('=== EXTRACTED TEXT PREVIEW ===');
      console.log(`Total length: ${combinedText.length} characters`);
      console.log('First 1000 chars:', combinedText.substring(0, 1000));
      console.log('Last 500 chars:', combinedText.substring(combinedText.length - 500));
      
      const dollarMatches = combinedText.match(/\$[\d,]+\.?\d*/g) || [];
      const quantityMatches = combinedText.match(/\d+\.?\d*\s*(SQ|SF|LF|EA|HR|DAY)/gi) || [];
      console.log(`Found ${dollarMatches.length} dollar amounts, ${quantityMatches.length} quantities with units`);
      console.log('=== END PREVIEW ===');
      
      updateJobData({ ...jobData, rawInput: combinedText });
      const totalPdfPages = queuedFiles.reduce((sum, f) => sum + (f.pdfPageCount || 1), 0);
      toast.success(`Extracted text from ${successCount} file(s) (${totalPdfPages} total pages)`);
      
      setIsExtracting(false);
      setExtractionProgress({ current: 0, total: 0, currentPage: 0, totalPagesInFile: 0 });

      // Auto-parse if one-click mode
      if (autoParse) {
        setStatus('Extraction complete. Now parsing with AI...');
        await handleParseWithText(combinedText);
      } else {
        setStatus(`Extraction complete! ${combinedText.length.toLocaleString()} chars, ${dollarMatches.length} amounts found. Click "Parse Estimate" to analyze.`);
      }
    } else {
      setStatus('No text could be extracted from the uploaded files.');
      setIsExtracting(false);
      setExtractionProgress({ current: 0, total: 0, currentPage: 0, totalPagesInFile: 0 });
    }
  };

  const clearQueue = () => {
    setQueuedFiles([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;
    await addFilesToQueue(files);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      await addFilesToQueue(files);
    }
  };

  const handleParseWithText = async (textToParse: string) => {
    if (!textToParse.trim()) {
      setStatus('Please enter raw estimate data before parsing.');
      return;
    }

    setIsParsing(true);
    
    const inputLength = textToParse.length;
    const estimatedSeconds = Math.min(90, Math.max(15, Math.ceil(inputLength / 3000)));
    setParseProgress({ elapsedSeconds: 0, estimatedTotal: estimatedSeconds });
    setStatus(`Parsing ${(inputLength / 1000).toFixed(0)}k characters...`);

    parseTimerRef.current = setInterval(() => {
      setParseProgress(prev => ({
        ...prev,
        elapsedSeconds: Math.min(prev.elapsedSeconds + 1, prev.estimatedTotal)
      }));
    }, 1000);

    try {
      console.log('=== SENDING TO PARSE ===');
      console.log(`Input length: ${textToParse.length} characters`);
      console.log('First 500 chars being sent:', textToParse.substring(0, 500));
      
      const { data, error } = await supabase.functions.invoke('parse-job-data', {
        body: { rawInput: textToParse }
      });

      if (error) throw error;

      if (data?.structuredResult) {
        const itemCount = data.structuredResult.materials?.length || 0;
        const rcvTotal = data.structuredResult.rcvTotal || 0;
        const acvTotal = data.structuredResult.acvTotal || 0;
        
        console.log('=== PARSE RESULTS ===');
        console.log(`RCV Total: $${rcvTotal.toLocaleString()}`);
        console.log(`Line items: ${itemCount}`);
        console.log('=== END RESULTS ===');
        
        const materials = data.structuredResult.materials || [];
        const tradeRCVs: Record<string, number> = {};
        
        TRADE_CATEGORIES.forEach(trade => {
          tradeRCVs[trade] = 0;
        });
        
        materials.forEach((item: MaterialItem) => {
          const qty = safeNum(item.quantity);
          const unitCost = safeNum(item.unitCost);
          const rcv = qty * unitCost;
          const trade = item.trade || 'Miscellaneous';
          if (tradeRCVs[trade] !== undefined) {
            tradeRCVs[trade] += rcv;
          } else {
            tradeRCVs['Miscellaneous'] += rcv;
          }
        });
        
        const newTradeStatus: Record<string, boolean> = {};
        TRADE_CATEGORIES.forEach(trade => {
          newTradeStatus[trade] = tradeRCVs[trade] > 0;
        });
        
        updateJobData({ 
          ...jobData, 
          rawInput: textToParse,
          structuredResult: data.structuredResult,
          tradeInclusionStatus: newTradeStatus as Record<TradeCategory, boolean>
        });
        setStatus(`Parsed ${itemCount} line items • RCV: $${rcvTotal.toLocaleString()} • ACV: $${acvTotal.toLocaleString()}`);
        toast.success(`Parsed ${itemCount} line items from estimate`);
      } else {
        throw new Error('No valid response from AI');
      }
    } catch (error: any) {
      console.error('Parse Error:', error);
      setStatus(`Failed to parse data. ${error.message || 'Check input format.'}`);
      toast.error('Failed to parse estimate');
    } finally {
      if (parseTimerRef.current) {
        clearInterval(parseTimerRef.current);
        parseTimerRef.current = null;
      }
      setParseProgress({ elapsedSeconds: 0, estimatedTotal: 0 });
      setIsParsing(false);
    }
  };

  const handleParse = async () => {
    if (!jobData.rawInput.trim()) {
      setStatus('Please enter raw estimate data before parsing.');
      return;
    }
    await handleParseWithText(jobData.rawInput);
  };




  const result = jobData.structuredResult;

  return (
    <div className="flex flex-col lg:flex-row h-full space-y-4 lg:space-y-0 lg:space-x-4">
      {/* Raw Input (Left Side) */}
      <div className="flex flex-col w-full lg:w-1/2 bg-card p-4 rounded-xl shadow-lg">
        <h3 className="text-xl font-semibold mb-3 text-foreground">1. Raw Estimate Input</h3>
        <p className="text-sm text-muted-foreground mb-3">
          Upload multiple pages/images or paste estimate text. For scanned PDFs, upload screenshots instead.
        </p>
        
        {/* File Upload Drop Zone */}
        <div 
          className={`mb-3 transition-all duration-200 ${isDragging ? 'scale-[1.02]' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf,image/jpeg,image/jpg,image/png,image/webp"
            onChange={handleFileUpload}
            className="hidden"
            id="file-upload"
            multiple
          />
          <Button
            onClick={() => fileInputRef.current?.click()}
            disabled={isExtracting || isParsing}
            variant="outline"
            className={`w-full border-dashed border-2 py-6 flex items-center justify-center gap-2 transition-all duration-200 ${
              isDragging 
                ? 'border-primary bg-primary/10 scale-[1.01]' 
                : 'hover:bg-muted/50'
            }`}
          >
            {isDragging ? (
              <>
                <Upload className="w-5 h-5 animate-bounce" />
                <span>Drop files here</span>
              </>
            ) : (
              <>
                <Plus className="w-5 h-5" />
                <FileText className="w-5 h-5" />
                <Image className="w-5 h-5" />
                <span>Add Pages (PDF, JPG, PNG)</span>
              </>
            )}
          </Button>
          <p className="text-xs text-muted-foreground text-center mt-1">
            Upload multiple pages • Supports PDF, JPG, PNG, WebP
          </p>
        </div>

        {/* Queued Files Display */}
        {queuedFiles.length > 0 && (
          <div className="mb-3 p-3 bg-muted rounded-lg">
            <div className="flex justify-between items-center mb-2">
              <div className="flex flex-col">
                <span className="text-sm font-semibold">
                  {queuedFiles.length} file{queuedFiles.length > 1 ? 's' : ''} queued
                </span>
                {(() => {
                  const totalPdfPages = queuedFiles.reduce((sum, f) => sum + (f.pdfPageCount || 0), 0);
                  const imageCount = queuedFiles.filter(f => !f.pdfPageCount).length;
                  if (totalPdfPages > 0 || imageCount > 0) {
                    return (
                      <span className="text-xs text-muted-foreground">
                        {totalPdfPages > 0 && <span className="text-primary font-medium">{totalPdfPages} PDF pages</span>}
                        {totalPdfPages > 0 && imageCount > 0 && ' + '}
                        {imageCount > 0 && `${imageCount} image${imageCount > 1 ? 's' : ''}`}
                        {' will be extracted'}
                      </span>
                    );
                  }
                  return null;
                })()}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={clearQueue}
                disabled={isExtracting}
                className="text-destructive hover:text-destructive h-7 px-2"
              >
                Clear All
              </Button>
            </div>
            <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
              {queuedFiles.map((qf, index) => (
                <div 
                  key={qf.id}
                  className={`relative flex items-center gap-2 px-2 py-1 rounded text-xs ${
                    qf.status === 'done' ? 'bg-green-100 dark:bg-green-900/30' :
                    qf.status === 'error' ? 'bg-red-100 dark:bg-red-900/30' :
                    qf.status === 'processing' ? 'bg-blue-100 dark:bg-blue-900/30' :
                    'bg-background'
                  }`}
                >
                  {qf.preview ? (
                    <img src={qf.preview} alt="" className="w-6 h-6 object-cover rounded" />
                  ) : (
                    <FileText className="w-4 h-4" />
                  )}
                  <span className="max-w-24 truncate">
                    {index + 1}. {qf.file.name}
                  </span>
                  {qf.pdfPageCount && qf.status === 'pending' && (
                    <span className="text-primary font-semibold">({qf.pdfPageCount} pg)</span>
                  )}
                  {qf.status === 'processing' && (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" />
                      {extractionProgress.totalPagesInFile > 0 && (
                        <span className="text-blue-600 dark:text-blue-400 font-medium">
                          {extractionProgress.currentPage}/{extractionProgress.totalPagesInFile}
                        </span>
                      )}
                    </>
                  )}
                  {qf.status === 'pending' && !isExtracting && (
                    <button
                      onClick={() => removeFromQueue(qf.id)}
                      className="ml-1 text-muted-foreground hover:text-destructive"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <Button
              onClick={() => processQueue(true)}
              disabled={isExtracting || isParsing || queuedFiles.length === 0}
              className="w-full mt-2 bg-accent"
            >
              {isExtracting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Extracting {extractionProgress.current}/{extractionProgress.total}...
                </>
              ) : isParsing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Parsing with AI...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 mr-2" />
                  Extract & Parse ({queuedFiles.length} File{queuedFiles.length > 1 ? 's' : ''})
                </>
              )}
            </Button>
          </div>
        )}

        <textarea
          placeholder="Extracted text will appear here, or paste your raw claim scope, estimate, or breakdown directly."
          value={jobData.rawInput}
          onChange={(e) => updateJobData({ ...jobData, rawInput: e.target.value })}
          className="flex-grow w-full p-3 border border-input rounded-lg resize-none text-sm bg-white text-black placeholder:text-gray-400 focus:ring-2 focus:ring-primary/50"
          rows={8}
        />
        <Button
          onClick={handleParse}
          disabled={isParsing || !jobData.rawInput.trim()}
          className="mt-3 py-3 font-bold shadow-md flex items-center justify-center gap-2 bg-accent"
        >
          {isParsing ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Parsing Financials & Trades...</span>
            </>
          ) : (
            <span>Parse Estimate (AI)</span>
          )}
        </Button>
        
        {/* Parsing Progress Indicator */}
        {isParsing && parseProgress.estimatedTotal > 0 && (
          <div className="mt-3 p-3 rounded-lg bg-primary/10 border border-primary/20">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium text-primary">AI Processing...</span>
              <span className="text-xs text-muted-foreground">
                {parseProgress.elapsedSeconds}s / ~{parseProgress.estimatedTotal}s
              </span>
            </div>
            <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-primary to-accent transition-all duration-1000 ease-linear"
                style={{ 
                  width: `${Math.min(95, (parseProgress.elapsedSeconds / parseProgress.estimatedTotal) * 100)}%` 
                }}
              />
            </div>
            <p className="text-xs text-muted-foreground mt-2 text-center">
              {parseProgress.elapsedSeconds < 5 
                ? 'Analyzing document structure...'
                : parseProgress.elapsedSeconds < 15 
                  ? 'Extracting financial data...'
                  : parseProgress.elapsedSeconds < 30
                    ? 'Categorizing line items by trade...'
                    : 'Finalizing totals and summary...'}
            </p>
          </div>
        )}
        
        {status && !isParsing && (
          <p 
            className={`mt-2 text-xs italic text-center ${status.includes('Failed') ? 'text-destructive' : 'text-primary'}`}
          >
            {status}
          </p>
        )}

        {/* Adjusted RCV Total Display */}
        <div className="mt-6 p-4 rounded-xl shadow-inner bg-muted">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-bold text-sm text-muted-foreground mb-1">
                Total RCV (Included Trades)
              </h4>
              <p className="text-3xl font-extrabold text-primary">
                ${adjustedRCVTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
            {result.materials && result.materials.length > 0 && (
              <div className="text-right text-xs text-muted-foreground">
                <p>{result.materials.filter((m: MaterialItem) => !m.excluded).length} line items</p>
                <p>{Object.values(groupedMaterials).filter(g => g.included && g.rcvCost > 0).length} trades included</p>
              </div>
            )}
          </div>
        </div>

        {/* Detailed Line Items Breakdown with Drag & Drop */}
        {result.materials && result.materials.length > 0 && (
          <div className="mt-4 p-4 rounded-xl shadow-inner bg-muted">
            <h4 className="font-bold text-lg mb-1 text-primary">
              Parsed Line Items ({result.materials.length})
            </h4>
            <p className="text-xs text-muted-foreground mb-3">
              Drag rows to reorder line items. Change trade assignments using the dropdown.
            </p>
            <DraggableLineItemsTable
              materials={result.materials}
              customTrades={customTrades}
              onReorder={(newMaterials) => {
                updateJobData({
                  ...jobData,
                  structuredResult: {
                    ...result,
                    materials: newMaterials
                  }
                });
              }}
              onTradeChange={(idx, newTrade) => {
                const updatedMaterials = [...result.materials];
                updatedMaterials[idx] = { ...updatedMaterials[idx], trade: newTrade };
                updateJobData({
                  ...jobData,
                  structuredResult: {
                    ...result,
                    materials: updatedMaterials
                  }
                });
              }}
              onExclusionToggle={(idx) => {
                const item = result.materials[idx];
                const isExcluded = item.excluded ?? false;
                const updatedMaterials = [...result.materials];
                updatedMaterials[idx] = { ...updatedMaterials[idx], excluded: !isExcluded };
                updateJobData({
                  ...jobData,
                  structuredResult: {
                    ...result,
                    materials: updatedMaterials
                  }
                });
                toast.info(isExcluded ? `Added "${item.item}" back to breakdown` : `Excluded "${item.item}" from breakdown`);
              }}
              onSortByTrade={() => {
                // Sort materials by trade category order and detect structures
                const sortedMaterials = [...result.materials];
                
                // First, detect duplicate items and assign structure IDs
                const itemOccurrences: Record<string, number> = {};
                sortedMaterials.forEach(item => {
                  const key = item.item.toLowerCase().trim();
                  itemOccurrences[key] = (itemOccurrences[key] || 0) + 1;
                });
                
                // Assign structure IDs to duplicates
                const itemCounters: Record<string, number> = {};
                const materialsWithStructures = sortedMaterials.map(item => {
                  const key = item.item.toLowerCase().trim();
                  if (itemOccurrences[key] > 1) {
                    itemCounters[key] = (itemCounters[key] || 0) + 1;
                    const structureId = itemCounters[key] === 1 
                      ? 'Main Dwelling' 
                      : `Separate Structure ${itemCounters[key] - 1}`;
                    return { ...item, structureId };
                  }
                  return { ...item, structureId: undefined };
                });
                
                // Sort by trade category order, then by structure
                const tradeOrder = TRADE_CATEGORIES.reduce((acc, trade, idx) => {
                  acc[trade] = idx;
                  return acc;
                }, {} as Record<string, number>);
                
                materialsWithStructures.sort((a, b) => {
                  const tradeA = tradeOrder[a.trade] ?? 999;
                  const tradeB = tradeOrder[b.trade] ?? 999;
                  if (tradeA !== tradeB) return tradeA - tradeB;
                  // Within same trade, group by item name to keep structures together
                  return a.item.localeCompare(b.item);
                });
                
                updateJobData({
                  ...jobData,
                  structuredResult: {
                    ...result,
                    materials: materialsWithStructures
                  }
                });
                toast.success('Line items sorted by trade and grouped by structure');
              }}
            />
          </div>
        )}
      </div>

      {/* Structured Result & Inclusion/Exclusion (Right Side) */}
      <div className="flex flex-col w-full lg:w-1/2 bg-card p-4 rounded-xl shadow-lg overflow-y-auto">
        <h3 className="text-xl font-semibold mb-3 text-foreground">2. Trade Scope Adjustment & Payment Calculation</h3>

        <div className="payment-box">
          <p className="text-primary-foreground text-base font-bold">First Payment Due (ACV of Included Trades):</p>
          <p className="text-primary-foreground text-3xl font-extrabold mt-1">$ {firstPaymentDue.toFixed(2)}</p>
        </div>

        {/* Deductible Breakdown */}
        <div className="p-3 mb-4 rounded-lg bg-muted text-sm font-semibold">
          <p className="text-primary font-semibold">ACV (Included Trades): ${adjustedACVTotal.toFixed(2)}</p>
          <p className="text-destructive">(-) Deductible: ${deductible.toFixed(2)}</p>
          <p className="pt-2 border-t mt-2 text-primary font-semibold">
            Remaining ACV After Deductible: ${acvMinusDeductible.toFixed(2)}
          </p>
        </div>

        {/* Scope Summary Preview - Editable with Templates */}
        <div className="mt-4 p-3 rounded-lg bg-muted/50 border border-border">
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-bold text-sm text-foreground flex items-center gap-2">
              <FileText className="w-4 h-4 text-primary" />
              Scope Summary (PDF Export)
            </h4>
            <div className="flex items-center gap-1">
              {/* Load Template Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                    disabled={templatesLoading || templates.length === 0}
                  >
                    <FileText className="w-3 h-3 mr-1" />
                    Load Template
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  {templates.length === 0 ? (
                    <DropdownMenuItem disabled>No templates saved</DropdownMenuItem>
                  ) : (
                    <>
                      {/* Personal Templates */}
                      {templates.filter(t => !t.is_company_template).length > 0 && (
                        <>
                          <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground flex items-center gap-1">
                            <User className="w-3 h-3" /> Personal Templates
                          </div>
                          {templates.filter(t => !t.is_company_template).map(template => (
                            <DropdownMenuItem key={template.id} className="flex justify-between group p-0">
                              <div className="flex-1 flex items-center gap-1 px-2 py-1.5">
                                <span 
                                  className="flex-1 cursor-pointer flex items-center gap-1"
                                  onClick={() => onScopeSummaryChange(template.content)}
                                >
                                  {template.id === defaultTemplateId && (
                                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                  )}
                                  {template.name}
                                </span>
                              </div>
                              <div className="flex items-center opacity-0 group-hover:opacity-100 pr-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-5 w-5 p-0 text-muted-foreground hover:text-amber-500"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setAsDefault(template.id === defaultTemplateId ? null : template.id);
                                  }}
                                  title={template.id === defaultTemplateId ? "Remove as default" : "Set as default"}
                                >
                                  <Star className={`w-3 h-3 ${template.id === defaultTemplateId ? 'fill-amber-400 text-amber-400' : ''}`} />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-5 w-5 p-0 text-destructive hover:text-destructive"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    deleteTemplate(template.id);
                                  }}
                                >
                                  <Trash2 className="w-3 h-3" />
                                </Button>
                              </div>
                            </DropdownMenuItem>
                          ))}
                        </>
                      )}
                      
                      {/* Company Templates */}
                      {templates.filter(t => t.is_company_template).length > 0 && (
                        <>
                          <DropdownMenuSeparator />
                          <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground flex items-center gap-1">
                            <Building2 className="w-3 h-3" /> Company Templates
                          </div>
                          {templates.filter(t => t.is_company_template).map(template => (
                            <DropdownMenuItem key={template.id} className="flex justify-between group p-0">
                              <div className="flex-1 flex items-center gap-1 px-2 py-1.5">
                                <span 
                                  className="flex-1 cursor-pointer flex items-center gap-1"
                                  onClick={() => onScopeSummaryChange(template.content)}
                                >
                                  {template.id === defaultTemplateId && (
                                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                  )}
                                  {template.name}
                                </span>
                              </div>
                              <div className="flex items-center opacity-0 group-hover:opacity-100 pr-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-5 w-5 p-0 text-muted-foreground hover:text-amber-500"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setAsDefault(template.id === defaultTemplateId ? null : template.id);
                                  }}
                                  title={template.id === defaultTemplateId ? "Remove as default" : "Set as default"}
                                >
                                  <Star className={`w-3 h-3 ${template.id === defaultTemplateId ? 'fill-amber-400 text-amber-400' : ''}`} />
                                </Button>
                                {isAdmin && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-5 w-5 p-0 text-destructive hover:text-destructive"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      deleteTemplate(template.id);
                                    }}
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </Button>
                                )}
                              </div>
                            </DropdownMenuItem>
                          ))}
                        </>
                      )}
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
              
              {/* Save as Template Button */}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowSaveTemplateDialog(true)}
                className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                title="Save as template"
              >
                <Save className="w-3 h-3 mr-1" />
                Save
              </Button>
              
              {/* Reset Button */}
              <Button
                variant="ghost"
                size="sm"
                onClick={onResetScopeSummary}
                className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                title="Reset to auto-generated summary"
              >
                <RotateCcw className="w-3 h-3 mr-1" />
                Reset
              </Button>
            </div>
          </div>
          <Textarea
            value={scopeSummary}
            onChange={(e) => onScopeSummaryChange(e.target.value)}
            className="text-xs min-h-[120px] bg-background resize-y"
            placeholder="Edit scope summary for PDF export..."
          />
          <p className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1">
            <Pencil className="w-3 h-3" />
            Edit above to customize. Save as template to reuse across estimates.
          </p>
        </div>
        
        {/* Save Template Dialog */}
        <Dialog open={showSaveTemplateDialog} onOpenChange={setShowSaveTemplateDialog}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Save Scope Summary Template</DialogTitle>
              <DialogDescription>
                Save this scope summary as a template to reuse across estimates.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <label htmlFor="template-name" className="text-sm font-medium">
                  Template Name
                </label>
                <Input
                  id="template-name"
                  value={templateName}
                  onChange={(e) => setTemplateName(e.target.value)}
                  placeholder="e.g., Standard Roofing Scope"
                />
              </div>
              {isAdmin && companyId && (
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="company-template"
                    checked={saveAsCompanyTemplate}
                    onCheckedChange={(checked) => setSaveAsCompanyTemplate(!!checked)}
                  />
                  <label
                    htmlFor="company-template"
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 flex items-center gap-1"
                  >
                    <Building2 className="w-3 h-3" />
                    Save as company template (visible to all team members)
                  </label>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowSaveTemplateDialog(false)}>
                Cancel
              </Button>
              <Button
                onClick={async () => {
                  if (!templateName.trim()) {
                    toast.error('Please enter a template name');
                    return;
                  }
                  const success = await saveTemplate(templateName.trim(), scopeSummary, saveAsCompanyTemplate);
                  if (success) {
                    setShowSaveTemplateDialog(false);
                    setTemplateName('');
                    setSaveAsCompanyTemplate(false);
                  }
                }}
                disabled={!templateName.trim()}
              >
                Save Template
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <h4 className="font-bold border-b pb-1 mt-4 text-foreground">
          Toggle Trades: Your Scope vs. Subcontracted/Excluded
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
          {[...TRADE_CATEGORIES, ...customTrades.map(ct => ct.name)].map(trade => {
            const isIncluded = jobData.tradeInclusionStatus[trade] || false;
            const group = groupedMaterials[trade] || { rcvCost: 0, depreciationCost: 0, acvCost: 0, opCost: 0 };
            const rcv = safeNum(group.rcvCost);
            const depreciation = safeNum(group.depreciationCost);
            const acv = safeNum(group.acvCost);
            const op = safeNum(group.opCost);

            return (
              <div
                key={trade}
                className={`trade-card ${isIncluded ? 'trade-card-included' : 'trade-card-excluded'}`}
              >
              <div className="flex justify-between items-center mb-2">
                  <span className="font-bold text-base text-card-foreground">{trade}</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isIncluded}
                      onChange={() => {
                        updateJobData({
                          ...jobData,
                          tradeInclusionStatus: {
                            ...jobData.tradeInclusionStatus,
                            [trade]: !isIncluded
                          }
                        });
                      }}
                      className="sr-only peer"
                    />
                    <div className={`w-11 h-6 rounded-full peer after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border after:rounded-full after:h-5 after:w-5 after:transition-all ${
                      isIncluded
                        ? 'bg-primary peer-checked:after:translate-x-full'
                        : 'bg-destructive peer-checked:after:translate-x-full'
                    }`}></div>
                  </label>
                </div>
                <div className="text-sm sm:text-sm space-y-1 mt-2">
                  <p className="font-semibold text-card-foreground text-base">RCV: ${rcv.toFixed(2)}</p>
                  <p className="text-muted-foreground">Dep: ${depreciation.toFixed(2)}</p>
                  <p className="font-bold text-card-foreground text-base">ACV: ${acv.toFixed(2)}</p>
                  {op > 0 && (
                    <p className="text-primary font-semibold">O&P: ${op.toFixed(2)}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
