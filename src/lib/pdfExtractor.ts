import * as pdfjsLib from 'pdfjs-dist';

// Set up the PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.worker.min.js`;

export interface PDFExtractionResult {
  success: boolean;
  text: string;
  pageCount: number;
  error?: string;
}

export interface PDFPageCountResult {
  success: boolean;
  pageCount: number;
  error?: string;
}

export type ProgressCallback = (currentPage: number, totalPages: number) => void;

/**
 * Get the page count of a PDF without extracting text
 */
export async function getPDFPageCount(file: File): Promise<PDFPageCountResult> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    
    return {
      success: true,
      pageCount: pdf.numPages
    };
  } catch (error) {
    console.error('PDF page count error:', error);
    return {
      success: false,
      pageCount: 0,
      error: error instanceof Error ? error.message : 'Failed to read PDF file'
    };
  }
}

/**
 * Extract text from ALL pages of a PDF file with progress callback
 */
export async function extractTextFromPDF(
  file: File,
  onProgress?: ProgressCallback,
  timeoutMs: number = 15000
): Promise<PDFExtractionResult> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    
    // Add timeout to prevent hanging on problematic PDFs
    const pdfPromise = pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const timeoutPromise = new Promise<never>((_, reject) => 
      setTimeout(() => reject(new Error('PDF_EXTRACTION_TIMEOUT')), timeoutMs)
    );
    
    const pdf = await Promise.race([pdfPromise, timeoutPromise]);
    
    console.log(`PDF loaded: ${pdf.numPages} pages`);
    
    let fullText = "";
    
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      // Report progress
      if (onProgress) {
        onProgress(pageNum, pdf.numPages);
      }
      
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      
      // Build structured text items with position info
      const items = textContent.items.map((item: any) => ({
        str: item.str,
        x: item.transform[4],
        y: item.transform[5],
        width: item.width,
        height: item.height
      }));

      // Sort by Y (top to bottom) then X (left to right)
      // Using a threshold to group items on the same line
      items.sort((a, b) => {
        const yDiff = Math.abs(a.y - b.y);
        if (yDiff > 5) return b.y - a.y; // Different lines, sort by Y descending
        return a.x - b.x; // Same line, sort by X ascending
      });

      let pageText = "";
      let lastY = -1;

      for (const item of items) {
        // Skip empty strings and garbage patterns
        if (!item.str.trim()) continue;
        
        // Filter out common garbage patterns from PDFs
        if (item.str.includes("QE0") || 
            item.str.includes("iz\\>d") || 
            (item.str.length > 50 && !item.str.includes(" ") && /[^a-zA-Z0-9\s.,\-$%()]/.test(item.str))) {
          continue;
        }

        // Add newline when moving to a new line
        if (lastY !== -1 && Math.abs(item.y - lastY) > 5) {
          pageText += "\n";
        } else if (lastY !== -1 && pageText.length > 0) {
          // Add space between items on same line
          pageText += " ";
        }
        
        pageText += item.str;
        lastY = item.y;
      }

      if (pageText.trim()) {
        fullText += `\n--- PAGE ${pageNum} ---\n${pageText.trim()}\n`;
      }
    }

    const cleanedText = fullText.trim();
    
    if (cleanedText.length < 50) {
      return {
        success: false,
        text: '',
        pageCount: pdf.numPages,
        error: 'Could not extract readable text from PDF. The PDF may be scanned/image-based. Try uploading screenshots of each page instead.'
      };
    }

    console.log(`Extracted ${cleanedText.length} characters from ${pdf.numPages} pages`);
    
    return {
      success: true,
      text: cleanedText,
      pageCount: pdf.numPages
    };
    
  } catch (error) {
    console.error('PDF extraction error:', error);
    const isTimeout = error instanceof Error && error.message === 'PDF_EXTRACTION_TIMEOUT';
    return {
      success: false,
      text: '',
      pageCount: 0,
      error: isTimeout 
        ? 'Client-side extraction timed out. Falling back to server OCR.'
        : (error instanceof Error ? error.message : 'Failed to read PDF file')
    };
  }
}

/**
 * Check if a file is a PDF
 */
export function isPDF(file: File): boolean {
  return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
}
