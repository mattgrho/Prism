import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// System prompt that matches the frontend's expected StructuredResult format
const SYSTEM_PROMPT = `You are the EstiGrab AI. Parse insurance estimate data into structured JSON.
Return ONLY valid JSON matching this EXACT structure - no markdown, no extra text:

{
  "customerName": "String (insured name from estimate)",
  "address": "String (property address from estimate)",
  "rcvTotal": Number (GRAND TOTAL Replacement Cost Value from the final summary/totals section - look for lines like "TOTALS" or "Total" with the highest RCV value),
  "depreciationTotal": Number (GRAND TOTAL depreciation from the final summary - this is rcvTotal minus acvTotal),
  "acvTotal": Number (GRAND TOTAL Actual Cash Value from final summary = RCV - Depreciation),
  "deductible": Number (deductible amount, usually shown as negative in totals, typically $1000-$5000),
  "roofAreaSqFt": Number (roof square footage if mentioned, otherwise 0),
  "totalOP": Number (TOTAL O&P/Overhead & Profit from the summary section if shown as a lump sum, otherwise 0),
  "opIncludedInLineItems": Boolean (true if O&P is shown per line item, false if it's only shown as a lump sum in summary or not shown at all),
  "totalTax": Number (TOTAL TAX from the summary section if shown as a lump sum, otherwise 0),
  "taxIncludedInLineItems": Boolean (true if tax is already included in line item RCVs, false if tax is only shown as a lump sum in summary),
  "materials": [
    {
      "lineNumber": "String (the line item number from the insurance estimate, e.g. '1', '2', '3' or '1.1', '1.2' etc.)",
      "item": "String (line item description)",
      "quantity": Number (the quantity from the estimate, or 1 if not specified),
      "unitCost": Number (the PER-UNIT cost, NOT the line total - if total is $2000 for 10 units, unitCost = 200),
      "trade": "Roof|Gutters|Solar|Windows|Fence|Siding|Paint|Garage Doors|Tarping|Miscellaneous",
      "opAmount": Number (O&P/Overhead & Profit amount for this line item if shown per-line, otherwise 0),
      "taxAmount": Number (Tax amount for this line item if shown per-line, otherwise 0),
      "depreciationAmount": Number (depreciation amount for this specific line item if shown, otherwise 0),
      "isNonRecoverableDepreciation": Boolean (true if depreciation is shown with angle brackets like <$1,234.56>, false if shown with parentheses like ($1,234.56) or plain numbers)
    }
  ],
  "summary": "String (brief 1-2 sentence summary of the estimate)"
}

CRITICAL: FIND THE GRAND TOTALS!
- Look for the FINAL summary section, often labeled "TOTALS", "Grand Total", "Category Summary TOTALS", or at the very end
- The rcvTotal should be the LARGEST RCV value in the document (often $50,000-$200,000 for major claims)
- Example: If you see "TOTALS | $128,200.60 | $20,028.34 | $85,659.61" - that's RCV=$128,200.60, O&P=$20,028.34, ACV=$85,659.61
- depreciationTotal = rcvTotal - acvTotal (calculate if not explicitly shown)
- VERIFY: RCV = ACV + Depreciation (this MUST be true)

CRITICAL: LINE ITEM NUMBERS
- Extract the line item number from the insurance estimate for each material item
- These are usually shown as sequential numbers (1, 2, 3...) or section numbers (1.1, 1.2, 2.1...)
- If no line number is visible, use the sequential position in the estimate

CRITICAL: DEPRECIATION TYPES - RECOVERABLE vs NON-RECOVERABLE
- RECOVERABLE DEPRECIATION: Shown with PARENTHESES like ($1,234.56) or as plain negative numbers
  - This depreciation CAN be recovered after work is completed
  - Set isNonRecoverableDepreciation: false
- NON-RECOVERABLE DEPRECIATION: Shown with ANGLE BRACKETS like <$1,234.56>
  - This depreciation CANNOT be recovered - it is permanently withheld
  - Set isNonRecoverableDepreciation: true
- If depreciation is shown for each line item, capture it in depreciationAmount
- Look carefully at the symbols around depreciation numbers to determine the type

CRITICAL: O&P (OVERHEAD & PROFIT) TRACKING
- O&P is typically 10% Overhead + 10% Profit = 20% of RCV added to the claim
- NOT all carriers include O&P - only extract if present in the estimate
- Look for columns labeled "O&P", "OH&P", "Overhead", "Profit", or "O&P Amount"
- IMPORTANT: O&P is NOT depreciated - it should be included in full in both ACV and RCV totals
- For each line item, capture the O&P amount if shown separately per-line (set opIncludedInLineItems: true)
- If O&P is shown as a lump sum at the end (e.g., "Overhead 10% = $X, Profit 10% = $Y"), capture totalOP with the combined amount and set opIncludedInLineItems: false
- Set opAmount to 0 if O&P is not included for that line item

CRITICAL: TAX TRACKING
- Some estimates show taxes as a LUMP SUM in the summary (e.g., "Total Tax: $400") rather than per line item
- If tax is lump-summed: Extract totalTax from the summary and set taxIncludedInLineItems: false
- If tax is already included per line item: Set taxIncludedInLineItems: true and taxAmount per item
- Tax follows the same distribution rules as O&P when lump-summed:
  - Calculate average tax percentage: avgTaxRate = totalTax / rcvTotal
  - This rate will be used to distribute tax proportionally to each line item/trade
- Look for "Tax", "Sales Tax", "Total Tax", "Tax Amount" in the summary section

CRITICAL CATEGORIZATION RULES - Assign each line item to ONE of these 10 trades:
1. Roof: Shingles, felts, underlayment, ridge caps, vents, flashings, drip edge, starter strip, OSB sheathing, trusses, roof-related items, metal roofing
2. Gutters: Gutters, downspouts, gutter guards, gutter screens, elbows
3. Solar: Solar panels, detach & reset solar, solar-related work
4. Windows: Windows, glazing, screens, window beads, sashes, window frames, storm windows
5. Fence: Fencing, fence posts, gates, fence stain, fence boards
6. Siding: Siding, stucco, metal lath & stucco, synthetic stucco, stucco patch, seal & paint stucco, EIFS, house wrap, stone veneer, exterior cladding, brick veneer, fascia, soffit, R&R fascia, R&R soffit, lap siding, board & batten, shake siding, hardie board, fiber cement
7. Paint: Exterior paint, interior paint, pressure washing, painting labor, stain, prime & paint exterior (NOT stucco - stucco items go to Siding)
8. Garage Doors: Overhead doors, garage door openers, garage door hardware
9. Tarping: Emergency tarping, shrink wrap, temporary repairs
10. Miscellaneous: Permits, taxes, debris removal, general labor, drywall, flooring, electrical, plumbing, HVAC, interior work, cabinets, doors, trim, insulation, framing, cleaning, content manipulation, anything not fitting above
    - NOTE: Stucco, fascia, and soffit items are SIDING, not Miscellaneous. "Prime & paint exterior" items that reference stucco surfaces are SIDING.
    - NOTE: General Contractor O&P line items should still be categorized to the trade they apply to, or Miscellaneous if it's a lump-sum O&P
    - NOTE: Do NOT put lump-sum tax as a line item - capture it in totalTax instead

CRITICAL FINANCIAL PARSING RULES:
- rcvTotal, depreciationTotal, acvTotal, deductible: Use the GRAND TOTAL/FINAL SUMMARY values from the estimate
- For materials array:
  - lineNumber: The exact line item number from the estimate document
  - quantity: The actual quantity number from the line item (e.g., 24.20 SQ, 281 LF, 1 EA)
  - unitCost: The UNIT COST (price per single unit), NOT the line total
  - opAmount: The O&P amount for this line item (if shown), otherwise 0
  - taxAmount: The tax amount for this line item (if shown per-line), otherwise 0
  - depreciationAmount: The depreciation for this specific line item if shown
  - isNonRecoverableDepreciation: true if depreciation uses angle brackets <>, false otherwise
  - IMPORTANT: If the estimate shows "47 SQ @ $47.05/SQ = $2211.35", then quantity=47 and unitCost=47.05
  - If only a line total is shown without unit price, set quantity=1 and unitCost=the line total
- RCV (Replacement Cost Value) = the full replacement cost
- Depreciation = usually shown as negative or in a depreciation column
- ACV (Actual Cash Value) = RCV minus Depreciation
- Deductible = shown as a negative number or labeled "deductible" (commonly $1000, $2000, $2500)

Parse ALL line items from ALL sections/rooms/areas into the materials array with appropriate trade categories.`;

const MAX_RETRIES = 3;

async function callOpenAI(systemPrompt: string, userContent: string): Promise<any> {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${Deno.env.get("OPENAI_API_KEY")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userContent }
      ],
      max_tokens: 8192,
      response_format: { type: "json_object" }
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    console.error("OpenAI Error:", data);
    throw new Error(data.error?.message || "OpenAI API Error");
  }

  return data;
}

function parseAIResponse(aiContent: string): any {
  // Clean any potential Markdown wrappers and invalid characters
  let cleanJson = aiContent
    .replace(/```json/g, '')
    .replace(/```/g, '')
    .replace(/[\x00-\x1F\x7F]/g, ' ')
    .replace(/,\s*}/g, '}')
    .replace(/,\s*]/g, ']')
    .trim();
  
  return JSON.parse(cleanJson);
}

// Validate and ensure the result matches expected structure
function validateAndNormalizeResult(result: any): any {
  const validTrades = ['Roof', 'Gutters', 'Solar', 'Windows', 'Fence', 'Siding', 'Paint', 'Garage Doors', 'Tarping', 'Miscellaneous'];
  
  const materials = (result.materials || result.line_items || []).map((item: any, index: number) => {
    // Normalize trade category
    let trade = item.trade || item.trade_category || 'Miscellaneous';
    if (!validTrades.includes(trade)) {
      trade = 'Miscellaneous';
    }
    
    return {
      lineNumber: item.lineNumber || item.line_number || String(index + 1),
      item: item.item || item.description || 'Line Item',
      quantity: Number(item.quantity) || 1,
      unitCost: Number(item.unitCost || item.rcv || item.unit_price || 0),
      trade: trade,
      opAmount: Number(item.opAmount || item.op_amount || item.overhead_profit || 0),
      taxAmount: Number(item.taxAmount || item.tax_amount || 0),
      depreciationAmount: Number(item.depreciationAmount || item.depreciation_amount || item.depreciation || 0),
      isNonRecoverableDepreciation: Boolean(item.isNonRecoverableDepreciation || item.is_non_recoverable_depreciation || false),
      excluded: false // Default: all items included
    };
  });

  // Calculate line item O&P total
  const lineItemOPTotal = materials.reduce((sum: number, item: any) => sum + (item.opAmount || 0), 0);
  
  // Calculate line item Tax total
  const lineItemTaxTotal = materials.reduce((sum: number, item: any) => sum + (item.taxAmount || 0), 0);
  
  // Determine if O&P is in line items or summary
  const summaryOP = Number(result.totalOP || result.total_op || 0);
  const opIncludedInLineItems = result.opIncludedInLineItems ?? (lineItemOPTotal > 0);
  
  // Determine if Tax is in line items or summary
  const summaryTax = Number(result.totalTax || result.total_tax || 0);
  const taxIncludedInLineItems = result.taxIncludedInLineItems ?? (lineItemTaxTotal > 0);
  
  return {
    customerName: result.customerName || result.insured_name || result.claim_info?.insured_name || 'Unknown',
    address: result.address || result.property_address || result.claim_info?.property_address || 'Unknown',
    rcvTotal: Number(result.rcvTotal || result.total_rcv || result.financial_summary?.total_rcv || 0),
    depreciationTotal: Number(result.depreciationTotal || result.total_depreciation || result.financial_summary?.total_depreciation || 0),
    acvTotal: Number(result.acvTotal || result.total_acv || result.financial_summary?.total_acv || 0),
    deductible: Math.abs(Number(result.deductible || result.financial_summary?.deductible || 0)),
    roofAreaSqFt: Number(result.roofAreaSqFt || 0),
    totalOP: summaryOP > 0 ? summaryOP : lineItemOPTotal,
    opIncludedInLineItems: opIncludedInLineItems,
    totalTax: summaryTax > 0 ? summaryTax : lineItemTaxTotal,
    taxIncludedInLineItems: taxIncludedInLineItems,
    materials: materials,
    summary: result.summary || 'Estimate parsed successfully.'
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const body = await req.json();
    const { rawInput } = body;

    if (!rawInput || typeof rawInput !== "string" || rawInput.trim().length < 10) {
      throw new Error("Please provide raw estimate text (rawInput) to parse.");
    }

    console.log(`Processing text input (${rawInput.length} chars) via GPT-4o...`);
    
    // Use up to 120,000 characters to capture full multi-page estimates
    // GPT-4o has 128k context window - this allows for comprehensive parsing
    const cleanInput = rawInput.substring(0, 120000);
    const userContent = `Parse this insurance estimate into the required JSON format. IMPORTANT: Extract ALL line items from ALL pages/sections. Look for the GRAND TOTAL or SUMMARY TOTALS section for rcvTotal, depreciationTotal, and acvTotal values. ALSO extract line item numbers and any O&P (Overhead & Profit) amounts if present.\n\n${cleanInput}`;

    let structuredResult;
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        console.log(`Attempt ${attempt}/${MAX_RETRIES}...`);
        const data = await callOpenAI(SYSTEM_PROMPT, userContent);
        const aiContent = data.choices[0].message.content;
        
        console.log(`Raw AI response (first 500 chars): ${aiContent.substring(0, 500)}`);
        
        const parsedResult = parseAIResponse(aiContent);
        structuredResult = validateAndNormalizeResult(parsedResult);
        
        console.log(`Successfully parsed JSON on attempt ${attempt}`);
        console.log(`Found ${structuredResult.materials?.length || 0} line items`);
        
        // Log O&P totals if present
        const totalOP = structuredResult.materials.reduce((sum: number, item: any) => sum + (item.opAmount || 0), 0);
        if (totalOP > 0) {
          console.log(`Total O&P found: $${totalOP.toFixed(2)}`);
        }
        
        break;
      } catch (parseError: any) {
        lastError = parseError;
        console.error(`Attempt ${attempt} failed:`, parseError.message);
        
        if (attempt < MAX_RETRIES) {
          console.log(`Retrying in 1 second...`);
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }
    }

    if (!structuredResult) {
      throw new Error(`Failed after ${MAX_RETRIES} attempts. Last error: ${lastError?.message}`);
    }

    return new Response(JSON.stringify({ structuredResult }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error: any) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});