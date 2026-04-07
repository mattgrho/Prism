import React, { useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { Card, CardContent } from '@/components/ui/card';
import { Upload } from 'lucide-react';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { ClientSelector } from '@/components/shared/ClientSelector';

// FORCE use of this specific worker version to fix "QE0" garbage text issues
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.worker.min.js`;

interface CreateJobUploadProps {
  userId: string;
  onClose?: () => void;
}

export const CreateJobUpload = ({ userId, onClose }: CreateJobUploadProps) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedClientId, setSelectedClientId] = useState('');

  const extractTextFromPDF = async (file: File): Promise<string> => {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
    let fullText = "";

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      
      const items = textContent.items.map((item: any) => ({
        str: item.str,
        x: item.transform[4],
        y: item.transform[5],
        hasEOL: item.hasEOL
      }));

      // Sort by Y (top->bottom) then X (left->right)
      items.sort((a, b) => {
        const yDiff = Math.abs(a.y - b.y);
        if (yDiff > 5) return b.y - a.y; 
        return a.x - b.x;
      });

      let pageText = "";
      let lastY = -1;

      items.forEach((item) => {
        // Garbage Filter: Skip strings that look like font codes (QE0, iz\>d)
        if (item.str.includes("QE0") || item.str.includes("iz\\>d") || (item.str.length > 50 && !item.str.includes(" "))) {
            return; 
        }

        if (lastY !== -1 && Math.abs(item.y - lastY) > 5) {
          pageText += "\n";
        } else if (lastY !== -1) {
          pageText += " ";
        }
        pageText += item.str;
        lastY = item.y;
      });

      fullText += `--- PAGE ${i} ---\n${pageText}\n\n`;
    }
    return fullText;
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      toast.error('Please upload a valid PDF file.');
      return;
    }

    setIsProcessing(true);
    toast.info("Extracting and analyzing PDF...");

    try {
      // 1. Extract Text
      const rawText = await extractTextFromPDF(file);
      
      if (rawText.length < 50 || rawText.includes("QE0")) {
        throw new Error("PDF Text extraction failed (Garbage Data). Please try a different PDF format.");
      }

      console.log("Cleaned Text Preview:", rawText.substring(0, 200));

      // 2. Send to AI Edge Function
      const { data, error } = await supabase.functions.invoke('parse-job-data', {
        body: { rawInput: rawText }
      });

      if (error) throw error;

      // 3. Save to Database
      const { error: dbError } = await supabase
        .from('jobs')
        .insert({
          user_id: userId,
          title: file.name.replace('.pdf', ''),
          raw_input: rawText,
          structured_result: data.structuredResult,
          last_saved: new Date().toISOString(),
          ...(selectedClientId && selectedClientId !== 'none' ? { client_id: selectedClientId } : {}),
        });

      if (dbError) throw dbError;

      toast.success("Estimate processed successfully!");
      if (onClose) onClose();

    } catch (err: any) {
      console.error("Upload failed:", err);
      toast.error(err.message || "Failed to upload estimate.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto border-2 border-dashed border-primary/20 bg-background">
      <CardContent className="flex flex-col items-center justify-center p-10 space-y-4">
        {isProcessing ? (
           <div className="flex flex-col items-center">
             <LoadingSpinner size="lg" text="Reading PDF & Categorizing Trades..." />
           </div>
        ) : (
          <>
            <div className="bg-primary/10 p-4 rounded-full">
                <Upload className="w-8 h-8 text-primary" />
            </div>
            <h3 className="text-xl font-semibold">Upload Estimate PDF</h3>
            <p className="text-sm text-muted-foreground text-center max-w-xs">
               Upload your Xactimate or insurance PDF. We will sort items into your 10 trade categories automatically.
             </p>
             <div className="w-full max-w-xs">
               <ClientSelector userId={userId} value={selectedClientId} onValueChange={setSelectedClientId} label="Link to Client" />
             </div>
             <label className="cursor-pointer bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-2 rounded-lg transition-colors mt-2">
               Select PDF File
               <input type="file" className="hidden" accept="application/pdf" onChange={handleFileUpload} />
             </label>
          </>
        )}
      </CardContent>
    </Card>
  );
};
