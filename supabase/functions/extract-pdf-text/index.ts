import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

async function ocrImage(imageBase64: string, mimeType: string, pageNumber: number, LOVABLE_API_KEY: string): Promise<string> {
  console.log(`Running OCR on page ${pageNumber}...`);
  
  const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${LOVABLE_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [
        { 
          role: "user", 
          content: [
            {
              type: "image_url",
              image_url: {
                url: `data:${mimeType};base64,${imageBase64}`
              }
            },
            {
              type: "text",
              text: `This is page ${pageNumber} of an insurance estimate document. Extract ALL text exactly as it appears.

Focus on:
1. Customer name and property address
2. All dollar amounts (RCV, ACV, depreciation, deductible, line item costs)
3. All line items with descriptions, quantities, units, and prices
4. Trade categories (Roofing, Siding, Gutters, Windows, Paint, etc.)
5. Claim numbers and dates

Return the extracted text in a clean format. Include ALL numbers and financial figures.
Preserve table structures. Do NOT summarize - extract actual text.`
            }
          ]
        }
      ],
    }),
  });

  if (response.status === 429) {
    throw new Error("Rate limit exceeded. Please try again in a moment.");
  }
  
  if (response.status === 402) {
    throw new Error("AI credits exhausted. Please add credits to continue.");
  }

  if (!response.ok) {
    const errorText = await response.text();
    console.error(`OCR error for page ${pageNumber}:`, response.status, errorText);
    throw new Error(`Failed to OCR page ${pageNumber}`);
  }

  const aiResult = await response.json();
  return aiResult.choices?.[0]?.message?.content || '';
}

// Extract text from PDF using direct text parsing - filters out binary streams
function extractTextFromPdfBinary(binaryString: string): string {
  const extractedChunks: string[] = [];
  let currentChunk = '';
  let insideStream = false;
  
  for (let i = 0; i < binaryString.length; i++) {
    const charCode = binaryString.charCodeAt(i);
    
    // Detect binary stream markers and skip them
    if (i < binaryString.length - 6) {
      const nextSix = binaryString.substring(i, i + 7);
      if (nextSix === 'stream\n' || nextSix === 'stream\r') {
        insideStream = true;
        if (currentChunk.length > 3) {
          extractedChunks.push(currentChunk);
        }
        currentChunk = '';
        continue;
      }
      const nextNine = binaryString.substring(i, i + 9);
      if (nextNine === 'endstream') {
        insideStream = false;
        i += 8; // Skip past 'endstream'
        continue;
      }
    }
    
    // Skip content inside streams (binary image/font data)
    if (insideStream) continue;
    
    if ((charCode >= 32 && charCode <= 126) || charCode === 10 || charCode === 13 || charCode === 9) {
      currentChunk += binaryString[i];
    } else {
      if (currentChunk.length > 3) {
        extractedChunks.push(currentChunk);
      }
      currentChunk = '';
    }
  }
  if (currentChunk.length > 3) {
    extractedChunks.push(currentChunk);
  }

  // Filter out PDF metadata and structural elements, keep only meaningful text
  const meaningfulText = extractedChunks
    .join(' ')
    .replace(/\s+/g, ' ')
    .replace(/[^\x20-\x7E\n\r\t]/g, '')
    // Remove PDF structural elements
    .replace(/%PDF-[\d.]+/g, '')
    .replace(/\d+\s+\d+\s+obj/g, '')
    .replace(/endobj/g, '')
    .replace(/<<[^>]*>>/g, ' ')
    .replace(/\/\w+/g, ' ')
    .replace(/\[\s*\]/g, '')
    .replace(/xref[\s\S]*?trailer/g, '')
    .replace(/startxref\s*\d+/g, '')
    .replace(/%%EOF/g, '')
    // Clean up whitespace
    .replace(/\s+/g, ' ')
    .trim();

  return meaningfulText;
}

// Check if extracted PDF text has actual usable content
function hasUsableContent(text: string): boolean {
  const hasFinancialData = /\$[\d,]+\.?\d*|\d+\.\d{2}/.test(text);
  const hasEstimateKeywords = /\b(RCV|ACV|depreciation|deductible|total|roofing|siding|gutters|windows|estimate|claim|insured|property|coverage|damage|repair|shingle|felt|labor)\b/i.test(text);
  const wordCount = text.split(/\s+/).filter(word => /^[a-zA-Z]{2,}$/.test(word)).length;
  
  console.log('PDF content check - hasFinancialData:', hasFinancialData, 'hasEstimateKeywords:', hasEstimateKeywords, 'wordCount:', wordCount);
  
  return text.length >= 500 && wordCount >= 50 && (hasFinancialData || hasEstimateKeywords);
}

// Clean up extracted text using AI - preserve ALL line items and financial data
async function cleanTextWithAI(rawText: string, LOVABLE_API_KEY: string): Promise<string> {
  // Use 120k to match parse-job-data limit - ensures complete estimates are processed
  const maxTextLength = 120000;
  const truncatedText = rawText.length > maxTextLength ? rawText.substring(0, maxTextLength) : rawText;
  
  const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${LOVABLE_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [
        { 
          role: "system", 
          content: `You are a PDF text extractor for insurance estimates. Your job is to CLEAN and PRESERVE the raw PDF text.

CRITICAL RULES:
1. PRESERVE ALL LINE ITEMS - Do not skip, summarize, or abbreviate ANY line items
2. PRESERVE ALL NUMBERS - Every dollar amount, quantity, measurement MUST be kept exactly
3. PRESERVE LINE ITEM NUMBERS - Keep the numbering (1, 2, 3... or 1.1, 1.2...)
4. PRESERVE FINANCIAL TOTALS - RCV, ACV, Depreciation, Deductible, O&P, Tax amounts
5. PRESERVE QUANTITIES AND UNITS - "24.20 SQ", "281 LF", "47.05/SQ" etc.

REMOVE ONLY:
- Garbled encoding characters and artifacts
- Repeated page headers/footers
- PDF metadata/binary noise
- Random symbols and encoding errors

OUTPUT FORMAT:
- Return cleaned text that maintains document structure
- Keep tables and columns aligned where possible
- Each line item should be on its own line or clearly separated
- Include ALL pages of content

DO NOT:
- Summarize or condense content
- Skip any line items
- Remove any financial figures
- Add commentary or explanations

Return ONLY the cleaned text with ALL line items preserved.`
        },
        { 
          role: "user", 
          content: `Extract and clean ALL text from this PDF. PRESERVE EVERY LINE ITEM AND EVERY NUMBER:\n\n${truncatedText}`
        }
      ],
      max_tokens: 16384,
    }),
  });

  if (!response.ok) {
    console.log('AI cleaning failed, returning raw text');
    return truncatedText;
  }

  const aiResult = await response.json();
  const cleanedText = aiResult.choices?.[0]?.message?.content || truncatedText;
  
  // If AI returned significantly less text, it might have summarized - return raw instead
  if (cleanedText.length < truncatedText.length * 0.1 && truncatedText.length > 5000) {
    console.log('AI may have over-summarized, returning raw text');
    return truncatedText;
  }
  
  return cleanedText;
}

// Try to OCR PDF as an image (for scanned PDFs)
async function ocrPdfAsImage(pdfBase64: string, LOVABLE_API_KEY: string): Promise<string | null> {
  console.log('Attempting to OCR PDF as image with Gemini 2.5 Pro...');
  
  try {
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-pro",
        messages: [
          { 
            role: "user", 
            content: [
              {
                type: "image_url",
                image_url: {
                  url: `data:application/pdf;base64,${pdfBase64}`
                }
              },
              {
                type: "text",
                text: `You are an expert insurance estimate document reader. This PDF contains an insurance damage estimate (likely from Xactimate, Symbility, or similar software).

CRITICAL: Extract ALL text and data from EVERY page of this document. Do not skip any pages.

For EACH line item, extract:
- Line item number (e.g., "1.", "2.", etc.)
- Description (exact text)
- Quantity and unit (e.g., "125.00 SF", "1.00 EA")
- Unit price/cost
- Total RCV (Replacement Cost Value)
- Depreciation amount (if shown)
- ACV (Actual Cash Value, if shown)
- Trade/category (Roofing, Siding, Gutters, Windows, Paint, Exterior, Interior, etc.)

Also extract:
- Customer/Insured name
- Property address
- Claim number
- Policy number
- Date of loss
- Deductible amount
- SUMMARY TOTALS: Total RCV, Total Depreciation, Total ACV, Net Claim
- Overhead and Profit (O&P) if listed (usually 10% overhead + 10% profit = 20% of RCV)

FORMAT: Present line items in a structured way:
LINE [number] | [Trade Category] | [Description] | Qty: [qty] [unit] | Unit: $[price] | RCV: $[amount] | Dep: $[amount] | ACV: $[amount]

At the end, include SUMMARY with all totals.

Extract EVERY line item - this document may have hundreds of items. Do not summarize or abbreviate.`
              }
            ]
          }
        ],
      }),
    });

    if (response.status === 429) {
      console.log('Rate limited on vision OCR');
      throw new Error("Rate limit exceeded. Please try again in a moment.");
    }

    if (response.status === 402) {
      console.log('Credits exhausted on vision OCR');
      throw new Error("AI credits exhausted. Please add credits to continue.");
    }

    if (!response.ok) {
      const errorText = await response.text();
      console.log('Gemini PDF vision failed:', response.status, errorText);
      return null;
    }

    const aiResult = await response.json();
    const text = aiResult.choices?.[0]?.message?.content || '';
    
    console.log('PDF vision OCR result length:', text.length);
    
    if (text.length > 100) {
      return text;
    }
    
    return null;
  } catch (error) {
    console.error('PDF OCR error:', error);
    if (error instanceof Error && (error.message.includes('Rate limit') || error.message.includes('credits'))) {
      throw error;
    }
    return null;
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { pdfBase64, imageBase64, mimeType } = await req.json();
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Handle direct image OCR
    if (imageBase64) {
      console.log('Received image data, using AI OCR to extract text...');
      const extractedText = await ocrImage(imageBase64, mimeType || 'image/jpeg', 1, LOVABLE_API_KEY);

      if (extractedText.length < 50) {
        throw new Error("Could not extract sufficient text from image. Please ensure the image is clear and readable.");
      }

      console.log('Image OCR complete, extracted length:', extractedText.length);

      return new Response(
        JSON.stringify({ 
          success: true, 
          text: extractedText,
          characterCount: extractedText.length 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    // Handle PDF extraction
    if (!pdfBase64) {
      throw new Error('No PDF or image data provided');
    }

    console.log('Received PDF data, analyzing content...');
    
    // Check file size
    const fileSizeKB = Math.round(pdfBase64.length * 0.75 / 1024);
    console.log('PDF size:', fileSizeKB, 'KB');
    
    if (fileSizeKB > 10000) {
      throw new Error(`PDF is too large (${fileSizeKB}KB). Please upload individual pages as images instead.`);
    }

    // Step 1: Try direct text extraction first
    const binaryString = atob(pdfBase64);
    const rawText = extractTextFromPdfBinary(binaryString);
    
    console.log('Direct text extraction result length:', rawText.length);
    
    if (hasUsableContent(rawText)) {
      console.log('Text-based PDF detected, cleaning with AI...');
      const cleanedText = await cleanTextWithAI(rawText, LOVABLE_API_KEY);
      console.log('Text extraction complete, cleaned length:', cleanedText.length);

      return new Response(
        JSON.stringify({ 
          success: true, 
          text: cleanedText,
          characterCount: cleanedText.length,
          method: 'text-extraction'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Step 2: PDF appears to be scanned/image-based, try vision OCR
    console.log('PDF appears to be scanned/image-based, trying vision OCR...');
    
    const visionResult = await ocrPdfAsImage(pdfBase64, LOVABLE_API_KEY);
    
    if (visionResult && visionResult.length > 100) {
      return new Response(
        JSON.stringify({ 
          success: true, 
          text: visionResult,
          characterCount: visionResult.length,
          method: 'vision-ocr'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Step 3: If all else fails, return helpful error
    throw new Error("Could not extract text from this PDF. For best results, please take screenshots of each page and upload them as images (JPG/PNG).");

  } catch (error) {
    console.error('Error extracting text:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to extract text' 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
