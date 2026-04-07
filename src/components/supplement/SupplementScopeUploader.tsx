import { useState, useRef, useCallback } from 'react';
import { User } from '@supabase/supabase-js';
import { ArrowLeft, Upload, FileText, Loader2, X, Image, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { extractTextFromPDF, isPDF, getPDFPageCount } from '@/lib/pdfExtractor';
import { StructuredResult, MaterialItem, TRADE_CATEGORIES, safeNum, TradeCategory, TRADE_COLORS, initialTradeStatus } from '@/lib/constants';
import { ClientSelector } from '@/components/shared/ClientSelector';

interface SupplementScopeUploaderProps {
  user: User;
  companyId: string | null;
  onBack: () => void;
  onScopeParsed: (result: StructuredResult, rawText: string, title: string, clientId?: string) => void;
}

const ACCEPTED_FILE_TYPES: Record<string, string> = {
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
  pdfPageCount?: number;
}

export const SupplementScopeUploader = ({ user, companyId, onBack, onScopeParsed }: SupplementScopeUploaderProps) => {
  const [rawText, setRawText] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [status, setStatus] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [queuedFiles, setQueuedFiles] = useState<QueuedFile[]>([]);
  const [extractionProgress, setExtractionProgress] = useState({ current: 0, total: 0, currentPage: 0, totalPagesInFile: 0 });
  const [parseProgress, setParseProgress] = useState({ elapsedSeconds: 0, estimatedTotal: 0 });
  const [parsedResult, setParsedResult] = useState<StructuredResult | null>(null);
  const [selectedClientId, setSelectedClientId] = useState('');
  const parseTimerRef = useRef<NodeJS.Timeout | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const createPreview = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      } else {
        resolve('');
      }
    });
  };

  const processFile = async (file: File, onPdfProgress?: (current: number, total: number) => void): Promise<string> => {
    const fileType = ACCEPTED_FILE_TYPES[file.type];
    if (!fileType) throw new Error('Invalid file type');

    const fileToBase64 = async (f: File): Promise<string> => {
      const arrayBuffer = await f.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      let binary = '';
      for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
      return btoa(binary);
    };

    if (isPDF(file)) {
      const result = await extractTextFromPDF(file, onPdfProgress);
      if (result.success && result.text.length > 100) return result.text;

      toast.info('Scanned PDF detected - using AI vision to extract text...');
      const base64 = await fileToBase64(file);
      const { data, error } = await supabase.functions.invoke('extract-pdf-text', {
        body: { pdfBase64: base64 }
      });
      if (error) throw error;
      if (data?.success && data?.text) return data.text;
      throw new Error(data?.error || 'Failed to extract text from scanned PDF');
    }

    const base64 = await fileToBase64(file);
    const { data, error } = await supabase.functions.invoke('extract-pdf-text', {
      body: { imageBase64: base64, mimeType: file.type }
    });
    if (error) throw error;
    if (data?.success && data?.text) return data.text;
    throw new Error(data?.error || 'Failed to extract text from image');
  };

  const addFilesToQueue = async (files: FileList | File[]) => {
    const validFiles: QueuedFile[] = [];
    for (const file of Array.from(files)) {
      if (!ACCEPTED_FILE_TYPES[file.type]) {
        toast.error(`${file.name}: Invalid file type. Use PDF, JPG, PNG, or WebP`);
        continue;
      }
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`${file.name}: File size must be less than 10MB`);
        continue;
      }
      const preview = await createPreview(file);
      let pdfPageCount: number | undefined;
      if (isPDF(file)) {
        const pageCountResult = await getPDFPageCount(file);
        if (pageCountResult.success) pdfPageCount = pageCountResult.pageCount;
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
      toast.success(`Added ${validFiles.length} file(s) to queue`);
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

    for (let i = 0; i < queuedFiles.length; i++) {
      const qf = queuedFiles[i];
      setExtractionProgress({ current: i + 1, total: queuedFiles.length, currentPage: 0, totalPagesInFile: qf.pdfPageCount || 0 });
      setStatus(`Processing file ${i + 1}/${queuedFiles.length}: ${qf.file.name}`);
      setQueuedFiles(prev => prev.map(f => f.id === qf.id ? { ...f, status: 'processing' as const } : f));

      try {
        const onPdfProgress = isPDF(qf.file) ? (currentPage: number, totalPages: number) => {
          setExtractionProgress(prev => ({ ...prev, currentPage, totalPagesInFile: totalPages }));
          setStatus(`File ${i + 1}/${queuedFiles.length}: Extracting page ${currentPage}/${totalPages}`);
        } : undefined;

        const text = await processFile(qf.file, onPdfProgress);
        extractedTexts.push(`--- File ${i + 1} (${qf.file.name}) ---\n${text}`);
        setQueuedFiles(prev => prev.map(f => f.id === qf.id ? { ...f, status: 'done' as const } : f));
      } catch (error: any) {
        setQueuedFiles(prev => prev.map(f => f.id === qf.id ? { ...f, status: 'error' as const } : f));
        toast.error(`${qf.file.name}: ${error.message}`);
      }
    }

    if (extractedTexts.length > 0) {
      const combinedText = extractedTexts.join('\n\n');
      setRawText(combinedText);
      setIsExtracting(false);

      if (autoParse) {
        setStatus('Extraction complete. Now parsing with AI...');
        await handleParseWithText(combinedText);
      } else {
        setStatus(`Extraction complete! ${combinedText.length.toLocaleString()} chars. Click "Parse Estimate" to analyze.`);
      }
    } else {
      setIsExtracting(false);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;
    await addFilesToQueue(files);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(false); };
  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files.length > 0) await addFilesToQueue(e.dataTransfer.files);
  };

  const handleParseWithText = async (textToParse: string) => {
    if (!textToParse.trim()) {
      toast.error('Please extract or paste estimate text first.');
      return;
    }

    setIsParsing(true);
    const inputLength = textToParse.length;
    const estimatedSeconds = Math.min(90, Math.max(15, Math.ceil(inputLength / 3000)));
    setParseProgress({ elapsedSeconds: 0, estimatedTotal: estimatedSeconds });
    setStatus(`Parsing ${(inputLength / 1000).toFixed(0)}k characters...`);

    parseTimerRef.current = setInterval(() => {
      setParseProgress(prev => ({ ...prev, elapsedSeconds: Math.min(prev.elapsedSeconds + 1, prev.estimatedTotal) }));
    }, 1000);

    try {
      const { data, error } = await supabase.functions.invoke('parse-job-data', {
        body: { rawInput: textToParse }
      });

      if (error) throw error;

      if (data?.structuredResult) {
        const result = data.structuredResult as StructuredResult;
        const itemCount = result.materials?.length || 0;
        setParsedResult(result);
        setStatus(`Parsed ${itemCount} line items • RCV: $${(result.rcvTotal || 0).toLocaleString()}`);
        toast.success(`Parsed ${itemCount} line items from insurance estimate`);
      } else {
        throw new Error('No valid response from AI');
      }
    } catch (error: any) {
      setStatus(`Failed to parse. ${error.message}`);
      toast.error('Failed to parse estimate');
    } finally {
      if (parseTimerRef.current) clearInterval(parseTimerRef.current);
      setParseProgress({ elapsedSeconds: 0, estimatedTotal: 0 });
      setIsParsing(false);
    }
  };

  const handleParse = async () => {
    await handleParseWithText(rawText);
  };

  const handleProceed = () => {
    if (!parsedResult) return;
    const title = parsedResult.customerName && parsedResult.customerName !== 'Unknown'
      ? `Supplement - ${parsedResult.customerName}`
      : `Supplement - ${new Date().toLocaleDateString()}`;
    const clientId = selectedClientId && selectedClientId !== 'none' ? selectedClientId : undefined;
    onScopeParsed(parsedResult, rawText, title, clientId);
  };

  // Group parsed materials by trade
  const groupedByTrade = parsedResult?.materials?.reduce((acc, item) => {
    const trade = item.trade || 'Miscellaneous';
    if (!acc[trade]) acc[trade] = [];
    acc[trade].push(item);
    return acc;
  }, {} as Record<string, MaterialItem[]>) || {};

  const progressPercent = extractionProgress.total > 0
    ? ((extractionProgress.current - 1) / extractionProgress.total) * 100 + 
      (extractionProgress.totalPagesInFile > 0 
        ? (extractionProgress.currentPage / extractionProgress.totalPagesInFile / extractionProgress.total) * 100 
        : (1 / extractionProgress.total) * 100)
    : 0;

  const parsePercent = parseProgress.estimatedTotal > 0
    ? (parseProgress.elapsedSeconds / parseProgress.estimatedTotal) * 100
    : 0;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background border-b px-4 py-3">
        <div className="max-w-5xl mx-auto flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={onBack}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-lg font-semibold text-foreground">Upload Insurance Scope</h1>
            <p className="text-xs text-muted-foreground">Upload and parse an insurance estimate to create a supplement</p>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto p-4 space-y-6">
        {/* Client Selector */}
        <ClientSelector userId={user.id} value={selectedClientId} onValueChange={setSelectedClientId} label="Link to Client" />

        {/* Step 1: Upload & Extract */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center font-bold">1</span>
              Upload Insurance Estimate
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Drop zone */}
            <div
              className={`border-2 border-dashed rounded-lg p-6 text-center transition-all cursor-pointer
                ${isDragging ? 'border-primary bg-primary/5 scale-[1.01]' : 'border-border hover:border-primary/50'}
                ${isExtracting ? 'pointer-events-none opacity-60' : ''}`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => !isExtracting && fileInputRef.current?.click()}
            >
              <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
              <p className="text-sm font-medium text-foreground">Drop PDF or images here</p>
              <p className="text-xs text-muted-foreground mt-1">PDF, JPG, PNG, WebP • Max 10MB each</p>
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                multiple
                onChange={handleFileUpload}
              />
            </div>

            {/* File queue */}
            {queuedFiles.length > 0 && (
              <div className="space-y-2">
                {queuedFiles.map(qf => (
                  <div key={qf.id} className="flex items-center gap-3 bg-muted/50 rounded-lg p-2">
                    {qf.preview ? (
                      <img src={qf.preview} alt="" className="w-8 h-8 rounded object-cover" />
                    ) : (
                      <FileText className="w-8 h-8 text-muted-foreground p-1" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{qf.file.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {qf.pdfPageCount ? `${qf.pdfPageCount} pages` : (qf.file.size / 1024).toFixed(0) + ' KB'}
                        {qf.status === 'done' && ' • ✓ Extracted'}
                        {qf.status === 'error' && ' • ✗ Failed'}
                        {qf.status === 'processing' && ' • Processing...'}
                      </p>
                    </div>
                    {qf.status === 'pending' && (
                      <Button variant="ghost" size="icon" onClick={() => removeFromQueue(qf.id)} className="h-6 w-6">
                        <X className="w-3 h-3" />
                      </Button>
                    )}
                    {qf.status === 'processing' && <Loader2 className="w-4 h-4 animate-spin text-primary" />}
                    {qf.status === 'done' && <CheckCircle2 className="w-4 h-4 text-green-600" />}
                  </div>
                ))}
                <Button
                  onClick={() => processQueue(true)}
                  disabled={isExtracting || isParsing || queuedFiles.every(f => f.status === 'done')}
                  className="w-full"
                >
                  {isExtracting ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Extracting...</>
                  ) : isParsing ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Parsing with AI...</>
                  ) : (
                    <><Upload className="w-4 h-4 mr-2" />Extract & Parse ({queuedFiles.filter(f => f.status === 'pending').length} File{queuedFiles.filter(f => f.status === 'pending').length !== 1 ? 's' : ''})</>
                  )}
                </Button>
              </div>
            )}

            {/* Extraction progress */}
            {isExtracting && (
              <div className="space-y-1">
                <Progress value={progressPercent} className="h-2" />
                <p className="text-xs text-muted-foreground">{status}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Step 2: Review Raw Text */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <span className={`w-6 h-6 rounded-full text-xs flex items-center justify-center font-bold ${rawText ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>2</span>
              Review Extracted Text
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Extracted text will appear here, or paste insurance estimate text directly..."
              className="min-h-[200px] font-mono text-xs"
            />
            <div className="flex items-center justify-between mt-3">
              <p className="text-xs text-muted-foreground">
                {rawText.length > 0 ? `${rawText.length.toLocaleString()} characters` : 'No text yet'}
              </p>
              <Button
                onClick={handleParse}
                disabled={isParsing || !rawText.trim()}
              >
                {isParsing ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Parsing...</>
                ) : (
                  <><FileText className="w-4 h-4 mr-2" />Parse Estimate</>
                )}
              </Button>
            </div>
            {isParsing && (
              <div className="mt-3 space-y-1">
                <Progress value={parsePercent} className="h-2" />
                <p className="text-xs text-muted-foreground">{status}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Step 3: Parsed Results */}
        {parsedResult && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center font-bold">3</span>
                Parsed Line Items
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Financial summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-muted rounded-lg p-3 text-center">
                  <p className="text-xs text-muted-foreground">RCV Total</p>
                  <p className="text-lg font-bold text-foreground">${(parsedResult.rcvTotal || 0).toLocaleString()}</p>
                </div>
                <div className="bg-muted rounded-lg p-3 text-center">
                  <p className="text-xs text-muted-foreground">ACV Total</p>
                  <p className="text-lg font-bold text-foreground">${(parsedResult.acvTotal || 0).toLocaleString()}</p>
                </div>
                <div className="bg-muted rounded-lg p-3 text-center">
                  <p className="text-xs text-muted-foreground">Depreciation</p>
                  <p className="text-lg font-bold text-foreground">${(parsedResult.depreciationTotal || 0).toLocaleString()}</p>
                </div>
                <div className="bg-muted rounded-lg p-3 text-center">
                  <p className="text-xs text-muted-foreground">Line Items</p>
                  <p className="text-lg font-bold text-foreground">{parsedResult.materials?.length || 0}</p>
                </div>
              </div>

              {/* Customer info */}
              {(parsedResult.customerName !== 'Unknown' || parsedResult.address !== 'Unknown') && (
                <div className="bg-muted/50 rounded-lg p-3">
                  <p className="text-sm font-medium">{parsedResult.customerName}</p>
                  <p className="text-xs text-muted-foreground">{parsedResult.address}</p>
                </div>
              )}

              {/* Trade breakdown */}
              <div className="space-y-3">
                {Object.entries(groupedByTrade).map(([trade, items]) => {
                  const tradeColor = TRADE_COLORS[trade] || TRADE_COLORS['Miscellaneous'];
                  const tradeTotal = items.reduce((sum, i) => sum + safeNum(i.quantity) * safeNum(i.unitCost), 0);

                  return (
                    <div key={trade} className="border rounded-lg overflow-hidden">
                      <div
                        className="px-3 py-2 flex justify-between items-center"
                        style={{ backgroundColor: tradeColor.bg, color: tradeColor.text, borderBottom: `1px solid ${tradeColor.border}` }}
                      >
                        <span className="text-sm font-semibold">{trade} ({items.length})</span>
                        <span className="text-sm font-bold">${tradeTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div className="divide-y divide-border">
                        {items.map((item, idx) => (
                          <div key={idx} className="px-3 py-2 flex justify-between items-center text-sm">
                            <div className="flex-1 min-w-0">
                              <span className="text-xs text-muted-foreground mr-2">#{item.lineNumber || idx + 1}</span>
                              <span className="text-foreground">{item.item}</span>
                            </div>
                            <div className="text-right ml-3 whitespace-nowrap">
                              <span className="text-muted-foreground text-xs mr-2">{safeNum(item.quantity)} × ${safeNum(item.unitCost).toFixed(2)}</span>
                              <span className="font-medium">${(safeNum(item.quantity) * safeNum(item.unitCost)).toFixed(2)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Proceed button */}
              <Button
                onClick={handleProceed}
                size="lg"
                className="w-full text-base font-semibold"
              >
                Create New Supplement Estimate →
              </Button>
            </CardContent>
          </Card>
        )}

        {status && !isExtracting && !isParsing && !parsedResult && (
          <p className="text-sm text-muted-foreground text-center">{status}</p>
        )}
      </div>
    </div>
  );
};
