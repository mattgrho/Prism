import { useState, useCallback } from 'react';
import { Upload, FileText, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { extractTextFromPDF, isPDF } from '@/lib/pdfExtractor';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { EagleViewMeasurements } from '@/types/retail';

interface EagleViewUploaderProps {
  onMeasurementsExtracted: (measurements: EagleViewMeasurements, rawText: string) => void;
  isProcessing: boolean;
  setIsProcessing: (processing: boolean) => void;
}

export const EagleViewUploader = ({
  onMeasurementsExtracted,
  isProcessing,
  setIsProcessing,
}: EagleViewUploaderProps) => {
  const [dragOver, setDragOver] = useState(false);
  const [extractionProgress, setExtractionProgress] = useState<string>('');

  const handleFile = useCallback(async (file: File) => {
    if (!isPDF(file)) {
      toast.error('Please upload a PDF file');
      return;
    }

    setIsProcessing(true);
    setExtractionProgress('Extracting text from PDF...');

    try {
      // Extract text from PDF
      const extractionResult = await extractTextFromPDF(file, (current, total) => {
        setExtractionProgress(`Extracting page ${current} of ${total}...`);
      });

      if (!extractionResult.success || !extractionResult.text) {
        toast.error(extractionResult.error || 'Failed to extract text from PDF');
        setIsProcessing(false);
        return;
      }

      setExtractionProgress('Parsing EagleView measurements with AI...');

      // Send to edge function for AI parsing
      const { data, error } = await supabase.functions.invoke('parse-eagleview', {
        body: { rawText: extractionResult.text },
      });

      if (error) {
        console.error('EagleView parse error:', error);
        toast.error('Failed to parse EagleView data');
        setIsProcessing(false);
        return;
      }

      if (!data?.success || !data?.measurements) {
        toast.error(data?.error || 'Failed to extract measurements');
        setIsProcessing(false);
        return;
      }

      const measurements: EagleViewMeasurements = {
        roofSquares: data.measurements.roofSquares || 0,
        wasteFactor: data.measurements.wasteFactor || 10,
        eavesLF: data.measurements.eavesLF || 0,
        rakesLF: data.measurements.rakesLF || 0,
        ridgesLF: data.measurements.ridgesLF || 0,
        hipsLF: data.measurements.hipsLF || 0,
        predominantPitch: data.measurements.predominantPitch || '',
        stories: data.measurements.stories || 1,
      };

      toast.success('EagleView measurements extracted!');
      onMeasurementsExtracted(measurements, extractionResult.text);
    } catch (err) {
      console.error('Upload error:', err);
      toast.error('Failed to process EagleView PDF');
    } finally {
      setIsProcessing(false);
      setExtractionProgress('');
    }
  }, [onMeasurementsExtracted, setIsProcessing]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }, [handleFile]);

  return (
    <Card className="border-dashed border-2 border-muted-foreground/25">
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Upload className="h-4 w-4" />
          Upload EagleView PDF
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div
          className={`relative rounded-lg p-6 text-center transition-colors ${
            dragOver
              ? 'bg-primary/10 border-primary'
              : 'bg-muted/30 hover:bg-muted/50'
          }`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
        >
          {isProcessing ? (
            <div className="flex flex-col items-center gap-3">
              <LoadingSpinner size="md" text={extractionProgress} />
            </div>
          ) : (
            <>
              <FileText className="h-10 w-10 mx-auto mb-3 text-muted-foreground" />
              <p className="text-sm text-muted-foreground mb-3">
                Drag & drop your EagleView PDF here, or click to browse
              </p>
              <input
                type="file"
                accept=".pdf"
                onChange={handleInputChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <Button variant="outline" size="sm" className="pointer-events-none">
                Select PDF
              </Button>
            </>
          )}
        </div>
        <div className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
          <AlertCircle className="h-3 w-3 mt-0.5 flex-shrink-0" />
          <span>
            AI will extract roof squares, waste factor, linear feet measurements, 
            pitch, and story count from your EagleView report.
          </span>
        </div>
      </CardContent>
    </Card>
  );
};