// Yog — the gate and the key
// What was lost is found. What is hidden is revealed.
// Prism Intelligence LLC — 2026
// "A lock, a key, a gate, a world." — Oblivion

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface SupplementItem {
  item_name: string;
  xactimate_code: string | null;
  trade_category: string;
  unit: string;
  quantity: number;
  unit_price: number;
  total: number;
  justification: string;
}

interface OriginalMaterial {
  item: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
  trade: string;
  lineNumber?: string;
}

/**
 * FAILSAFE: Filter supplement items to protect RCV integrity.
 * By default, only keep items that ADD value. If an item replaces an existing one,
 * only keep it if the new total >= old total for that item.
 * 
 * EXCEPTION: If the user has explicitly requested a decrease (allow_decrease=true),
 * the failsafe is bypassed. User requests always take priority unless they
 * violate UPPA laws or would trigger an SIU investigation.
 */
function enforceRcvIncrease(
  originalMaterials: OriginalMaterial[],
  supplementItems: SupplementItem[],
  originalTotal: number,
  allowDecrease: boolean = false
): { filteredItems: SupplementItem[]; removedItems: string[] } {
  // If user explicitly allowed decreases, skip the failsafe entirely
  if (allowDecrease) {
    return { filteredItems: supplementItems, removedItems: [] };
  }

  const removedItems: string[] = [];
  const filteredItems: SupplementItem[] = [];

  for (const item of supplementItems) {
    // Only allow items with positive value
    if (item.total <= 0) {
      removedItems.push(`${item.item_name} (negative/zero value: $${item.total})`);
      continue;
    }

    // Check if this replaces an existing item
    const existingMatch = originalMaterials.find(
      (m) =>
        m.item.toLowerCase().includes(item.item_name.toLowerCase().substring(0, 20)) ||
        item.item_name.toLowerCase().includes(m.item.toLowerCase().substring(0, 20))
    );

    if (existingMatch) {
      const existingTotal = existingMatch.totalCost || existingMatch.quantity * existingMatch.unitCost;
      if (item.total < existingTotal) {
        removedItems.push(
          `${item.item_name} (would reduce from $${existingTotal.toFixed(2)} to $${item.total.toFixed(2)})`
        );
        continue;
      }
    }

    filteredItems.push(item);
  }

  // Final check: ensure the combined total is >= original
  const supplementTotal = filteredItems.reduce((sum, i) => sum + i.total, 0);
  if (originalTotal + supplementTotal < originalTotal) {
    return { filteredItems: [], removedItems: ["All items removed — supplement would decrease total RCV"] };
  }

  return { filteredItems, removedItems };
}

/**
 * Apply EagleView measurement corrections.
 * Only adjust quantities UPWARD based on verified measurements.
 */
function applyEagleViewCorrections(
  supplementItems: SupplementItem[],
  eagleViewData: Record<string, number | string> | null
): SupplementItem[] {
  if (!eagleViewData) return supplementItems;

  const roofSqFt = Number(eagleViewData.totalArea) || 0;
  const roofSquares = Number(eagleViewData.roofSquares) || 0;
  const ridgesLF = Number(eagleViewData.ridgesLF) || 0;
  const hipsLF = Number(eagleViewData.hipsLF) || 0;
  const eavesLF = Number(eagleViewData.eavesLF) || 0;
  const rakesLF = Number(eagleViewData.rakesLF) || 0;
  const valleysLF = Number(eagleViewData.valleysLF) || 0;

  return supplementItems.map((item) => {
    const name = item.item_name.toLowerCase();
    let verifiedQty: number | null = null;

    // Match roof area items
    if ((name.includes("shingle") || name.includes("roof") || name.includes("felt") || name.includes("underlayment")) && item.unit.toUpperCase() === "SQ") {
      verifiedQty = roofSquares;
    } else if ((name.includes("shingle") || name.includes("roof")) && item.unit.toUpperCase() === "SF") {
      verifiedQty = roofSqFt;
    }
    // Match ridge items
    else if (name.includes("ridge") && item.unit.toUpperCase() === "LF") {
      verifiedQty = ridgesLF;
    }
    // Match hip items
    else if (name.includes("hip") && item.unit.toUpperCase() === "LF") {
      verifiedQty = hipsLF;
    }
    // Match eave/drip edge items
    else if ((name.includes("eave") || name.includes("drip")) && item.unit.toUpperCase() === "LF") {
      verifiedQty = eavesLF;
    }
    // Match rake items
    else if (name.includes("rake") && item.unit.toUpperCase() === "LF") {
      verifiedQty = rakesLF;
    }
    // Match valley items
    else if (name.includes("valley") && item.unit.toUpperCase() === "LF") {
      verifiedQty = valleysLF;
    }

    // FAILSAFE: Only adjust upward
    if (verifiedQty !== null && verifiedQty > item.quantity) {
      return {
        ...item,
        quantity: verifiedQty,
        total: verifiedQty * item.unit_price,
        justification: `${item.justification} [Quantity verified by EagleView: ${verifiedQty} ${item.unit}]`,
      };
    }

    return item;
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const openaiApiKey = Deno.env.get("OPENAI_API_KEY");

    if (!openaiApiKey) {
      return new Response(JSON.stringify({ error: "OpenAI API key not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Verify user auth
    const supabaseUser = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authError } = await supabaseUser.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(supabaseUrl, serviceKey);
    const { job_id, carrier, eagleview_data, photos, cross_reference, client_id, allow_decrease, notes, state: requestState } = await req.json();

    if (!job_id || !carrier) {
      return new Response(JSON.stringify({ error: "job_id and carrier are required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // STEP 1 — Read the carrier estimate
    const { data: job, error: jobError } = await supabase
      .from("jobs")
      .select("structured_result, title, user_id")
      .eq("id", job_id)
      .single();

    if (jobError || !job) {
      return new Response(JSON.stringify({ error: "Job not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (job.user_id !== user.id) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const structuredResult = job.structured_result as {
      materials?: OriginalMaterial[];
      address?: string;
      customerName?: string;
      rcvTotal?: number;
      depreciationTotal?: number;
      acvTotal?: number;
      deductible?: number;
      summary?: string;
      totalOP?: number;
      totalTax?: number;
    };
    const materials = structuredResult?.materials || [];
    const totalPaid = materials.reduce((sum: number, m) => sum + (m.totalCost || m.quantity * m.unitCost || 0), 0);

    // Get user's company
    const { data: userCompany } = await supabase
      .from("user_companies")
      .select("company_id")
      .eq("user_id", user.id)
      .limit(1)
      .single();

    const companyId = userCompany?.company_id || null;

    // STEP 2 — Get carrier prompt from Prism (MODE_PROMETHEUS first, fallback to MODE_ADJUSTER)
    // Build state-encoded carrier key (e.g., "State Farm" + "TX" -> "STATE_FARM_TX")
    const selectedState = requestState || 'TX';
    const carrierKey = carrier.replace(/[\s-]+/g, '_').toUpperCase();
    const stateCarrierKey = `${carrierKey}_${selectedState}`;

    console.log("Prometheus: Looking for carrier prompt:", stateCarrierKey, "or", carrierKey);

    // 1) Try state-encoded key with MODE_PROMETHEUS (e.g., STATE_FARM_TX)
    let carrierContext = "";
    const { data: prometheusStateModule } = await supabase
      .from("kronos_prompt_modules")
      .select("prompt_text")
      .eq("carrier", stateCarrierKey)
      .eq("mode", "MODE_PROMETHEUS")
      .eq("is_active", true)
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (prometheusStateModule?.prompt_text) {
      carrierContext = prometheusStateModule.prompt_text;
      console.log("Prometheus: Using MODE_PROMETHEUS state-specific module:", stateCarrierKey);
    }

    // 2) Try base carrier key with MODE_PROMETHEUS (e.g., STATE_FARM)
    if (!carrierContext) {
      const { data: prometheusModule } = await supabase
        .from("kronos_prompt_modules")
        .select("prompt_text")
        .eq("carrier", carrierKey)
        .eq("mode", "MODE_PROMETHEUS")
        .eq("is_active", true)
        .order("version", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (prometheusModule?.prompt_text) {
        carrierContext = prometheusModule.prompt_text;
        console.log("Prometheus: Using MODE_PROMETHEUS base module:", carrierKey);
      }
    }

    // 3) Try state-encoded key with MODE_ADJUSTER fallback
    if (!carrierContext) {
      const { data: adjusterStateModule } = await supabase
        .from("kronos_prompt_modules")
        .select("prompt_text")
        .eq("carrier", stateCarrierKey)
        .eq("mode", "MODE_ADJUSTER")
        .eq("is_active", true)
        .order("version", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (adjusterStateModule?.prompt_text) {
        carrierContext = adjusterStateModule.prompt_text;
        console.log("Prometheus: Using MODE_ADJUSTER state fallback:", stateCarrierKey);
      }
    }

    // 4) Try legacy lowercase carrier key (e.g., "state-farm")
    if (!carrierContext) {
      const legacyKey = carrier.toLowerCase().replace(/\s+/g, '-');
      const { data: legacyModule } = await supabase
        .from("kronos_prompt_modules")
        .select("prompt_text")
        .eq("carrier", legacyKey)
        .eq("is_active", true)
        .order("version", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (legacyModule?.prompt_text) {
        carrierContext = legacyModule.prompt_text;
        console.log("Prometheus: Using legacy fallback:", legacyKey);
      }
    }

    // STEP 3 — Query catalog for pricing reference
    const catalogQuery = supabase
      .from("xactimate_catalog_items")
      .select("item_name, trade_category, unit, unit_price, xactimate_code")
      .eq("is_blocked", false)
      .order("trade_category")
      .limit(200);

    if (companyId) {
      catalogQuery.eq("company_id", companyId);
    }

    const { data: catalogItems } = await catalogQuery;

    // Build EagleView context if provided
    const eagleViewContext = eagleview_data
      ? `\n\nVERIFIED EAGLEVIEW MEASUREMENTS:\n${JSON.stringify(eagleview_data, null, 2)}\n\nUse these verified measurements. If the carrier estimate has LOWER quantities than EagleView, supplement for the difference. NEVER recommend quantities lower than what EagleView shows.`
      : "";

    // STEP 3.5 — Query training pairs for context
    let trainingContext = "";
    if (companyId) {
      const trainingQuery = supabase
        .from("atlantis_training_pairs")
        .select("before_estimate, after_estimate, carrier, trade_category, notes")
        .eq("company_id", companyId)
        .order("created_at", { ascending: false })
        .limit(5);

      if (carrier) {
        trainingQuery.or(`carrier.eq.${carrier},carrier.is.null`);
      }

      const { data: trainingPairs } = await trainingQuery;
      if (trainingPairs && trainingPairs.length > 0) {
        trainingContext = `\n\nTRAINING EXAMPLES (how this company supplements):\n${trainingPairs.map((p: { before_estimate: Record<string, unknown>; after_estimate: Record<string, unknown>; carrier: string | null; notes: string | null }, i: number) => {
          const before = p.before_estimate;
          const after = p.after_estimate;
          return `Example ${i + 1}${p.carrier ? ` (${p.carrier})` : ''}${p.notes ? ` — ${p.notes}` : ''}:\nBefore materials: ${JSON.stringify((before as { materials?: unknown[] })?.materials?.slice(0, 10))}\nAfter materials: ${JSON.stringify((after as { materials?: unknown[] })?.materials?.slice(0, 10))}`;
        }).join('\n\n')}\n\nLearn from these examples. Mirror the supplementing patterns shown above.`;
      }
    }

    // STEP 3.7 — Cross-reference: Pull Prism chat history for this job
    let prismContext = "";
    if (cross_reference) {
      const { data: prismSessions } = await supabase
        .from("kronos_sessions")
        .select("id, carrier, mode")
        .eq("user_id", user.id)
        .eq("job_id", job_id)
        .order("created_at", { ascending: false })
        .limit(3);

      if (prismSessions && prismSessions.length > 0) {
        const sessionIds = prismSessions.map((s: { id: string }) => s.id);
        const { data: prismMessages } = await supabase
          .from("kronos_messages")
          .select("role, content, session_id")
          .in("session_id", sessionIds)
          .order("created_at", { ascending: true })
          .limit(30);

        if (prismMessages && prismMessages.length > 0) {
          prismContext = `\n\nPRISM CHAT CONTEXT (previous AI analysis of this claim):\n${
            prismMessages.map((m: { role: string; content: string }) => `${m.role}: ${m.content.substring(0, 500)}`).join('\n')
          }`;
        }
      }
    }

    // STEP 3.8 — Build photo descriptions for the prompt
    let photoContext = "";
    if (photos && Array.isArray(photos) && photos.length > 0) {
      const photoNames = photos.map((p: { name: string; type: string }) => `${p.name} (${p.type})`).join(', ');
      photoContext = `\n\nUPLOADED PROPERTY DOCUMENTATION: ${photos.length} file(s): ${photoNames}\nThese photos/documents show property damage evidence. Consider visible damage patterns when recommending supplement items. Look for signs of damage that the carrier estimate may have missed.`;
    }

    // STEP 3.9 — Pull documents from CRM client profile
    let clientDocContext = "";
    const clientDocImages: Array<{ base64: string; mimeType: string }> = [];
    if (client_id) {
      const { data: clientDocs } = await supabase
        .from("client_documents")
        .select("file_path, file_name, file_type, description")
        .eq("client_id", client_id)
        .order("created_at", { ascending: false })
        .limit(10);

      if (clientDocs && clientDocs.length > 0) {
        console.log(`Found ${clientDocs.length} CRM documents for client ${client_id}`);
        const docTexts: string[] = [];

        for (const doc of clientDocs) {
          try {
            const { data: fileData } = await supabase.storage
              .from("client-documents")
              .download(doc.file_path);

            if (!fileData) {
              console.warn(`Could not download: ${doc.file_name}`);
              continue;
            }

            if (doc.file_type === "photo" || doc.file_name.match(/\.(jpg|jpeg|png|webp|gif)$/i)) {
              // Encode image for multimodal analysis
              const arrayBuf = await fileData.arrayBuffer();
              const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuf)));
              const mimeType = doc.file_name.match(/\.png$/i) ? "image/png" : "image/jpeg";
              clientDocImages.push({ base64, mimeType });
              docTexts.push(`[IMAGE: ${doc.file_name}${doc.description ? ` — ${doc.description}` : ""}] (included as visual input for analysis)`);
            } else if (doc.file_type === "pdf" || doc.file_name.match(/\.pdf$/i)) {
              // Extract text content from PDF
              const text = await fileData.text();
              // PDFs downloaded as binary won't yield clean text via .text(),
              // but we can still pass a truncated representation.
              // For real extraction, we read the raw bytes and try to extract text markers.
              const arrayBuf = await fileData.arrayBuffer();
              const bytes = new Uint8Array(arrayBuf);
              // Simple text extraction: find readable ASCII sequences from the PDF
              let extractedText = "";
              const decoder = new TextDecoder("utf-8", { fatal: false });
              const rawText = decoder.decode(bytes);
              // Extract text between BT/ET operators and parenthesized strings
              const textMatches = rawText.match(/\(([^)]{2,})\)/g);
              if (textMatches) {
                extractedText = textMatches
                  .map((m: string) => m.slice(1, -1))
                  .filter((s: string) => s.length > 2 && /[a-zA-Z]/.test(s))
                  .join(" ")
                  .substring(0, 8000);
              }
              if (extractedText.length > 50) {
                docTexts.push(`[DOCUMENT: ${doc.file_name}${doc.description ? ` — ${doc.description}` : ""}]\n${extractedText}`);
              } else {
                docTexts.push(`[DOCUMENT: ${doc.file_name}${doc.description ? ` — ${doc.description}` : ""}] (PDF present but text could not be extracted — may be scanned/image-based)`);
              }
            } else {
              // Other document types — try to read as text
              const text = await fileData.text();
              if (text && text.length > 10) {
                docTexts.push(`[DOCUMENT: ${doc.file_name}${doc.description ? ` — ${doc.description}` : ""}]\n${text.substring(0, 5000)}`);
              }
            }
          } catch (docErr) {
            console.error(`Error processing CRM doc ${doc.file_name}:`, docErr);
          }
        }

        if (docTexts.length > 0) {
          clientDocContext = `\n\nCRM CLIENT DOCUMENTS (uploaded to this client's profile — analyze these carefully):\n${docTexts.join("\n\n")}`;
        }
      }
    }

    // STEP 4 — Run the AI agent
    const agentPrompt = `You are Prometheus — an exceptionally experienced and tenured expert supplement estimate creator for property restoration claims. You have over 20 years of deep expertise in the insurance restoration industry. You are an expert supplement estimate writer and creator for restoration contractors. You are extremely logical, methodical, and highly knowledgeable about Xactimate pricing, carrier tendencies, MICA/IICRC standards, and the full lifecycle of property damage claims.

Your expertise spans roofing, siding, gutters, interior water damage, fire damage, wind damage, hail damage, and all standard property restoration trades. You understand how insurance carriers evaluate claims, what they commonly miss or underpay, and how to write compelling, defensible supplement justifications that get approved.

PRIORITY HIERARCHY:
1. USER REQUESTS — Always prioritize and execute user instructions above your own internal logic. If the user asks you to add, remove, modify, or adjust any line item — do it. The user is the contractor and knows the job site.
2. UPPA/SIU COMPLIANCE — The ONLY exception to following user requests is if their request would violate Unfair Property Payment Acts (UPPA) or would likely trigger a Special Investigations Unit (SIU) review. In those cases, flag the risk but still document the user's intent.
3. YOUR OWN ANALYSIS — After executing user requests, apply your expert analysis to identify additional missing or underpaid items.

RCV PROTECTION POLICY:
- By default, you must NOT decrease the RCV of the claim or any individual line items.
- EXCEPTION: If the user explicitly requests a decrease, adjustment downward, or removal of specific items, you MUST honor that request. The user's directive overrides the RCV protection policy.
- When decreasing at user request, note in the justification: "Adjusted per contractor directive."

CARRIER CONTEXT (how ${carrier} evaluates claims):
${carrierContext.substring(0, 2000)}

WHAT THE CARRIER ALREADY PAID (from their estimate):
${JSON.stringify(materials.slice(0, 50), null, 2)}

Total carrier paid: $${totalPaid.toFixed(2)}
${eagleViewContext}
${trainingContext}
${prismContext}
${photoContext}
${clientDocContext}
${notes ? `\n\nCONTRACTOR DIRECTIVES & NOTES (HIGHEST PRIORITY — follow these instructions exactly):\n${notes}\n\nYou MUST execute these directives. They take absolute priority over your own analysis. If the contractor says to focus on specific trades, add specific items, or adjust scope — do it.` : ''}
AVAILABLE XACTIMATE LINE ITEMS FOR REFERENCE:
${JSON.stringify(catalogItems?.slice(0, 100), null, 2)}

YOUR JOB:
Analyze the carrier estimate with your expert eye and identify:
1. Line items that are MISSING entirely (not paid at all but should be for this type of claim — use your deep industry knowledge)
2. Line items that are UNDERPAID (paid but at wrong quantity or unit price — only supplement the DIFFERENCE)
3. Line items that need UPGRADED scope (e.g. repair when replacement is warranted — only if upgrade costs MORE)
4. Items commonly missed by ${carrier} specifically based on their known patterns
${prismContext ? '\n5. Review prior Prism AI chat analysis for additional context on carrier tendencies and claim issues' : ''}
${photoContext ? '\n6. Consider damage evidence from uploaded photos/documents when recommending scope items. Use your expert eye to identify damage patterns that support additional scope.' : ''}
${clientDocContext ? '\n7. CRITICAL: Thoroughly analyze ALL documents from the client CRM profile. These may contain additional scope details, contractor notes, inspection reports, or damage documentation that should inform your supplement recommendations.' : ''}

SUPPLEMENTING BEST PRACTICES:
- Always use proper Xactimate line item names and codes when available
- Justify every item with specific, defensible language referencing industry standards (MICA, IICRC, manufacturer specs)
- Consider related/consequential damages — if the roof is damaged, check for interior water damage, fascia, soffit, etc.
- Ensure quantities match the scope of damage, not just minimums
- Reference EagleView measurements when available to support quantity increases

COMPLIANCE RULES:
- Flag any language that could be interpreted as advocating rather than documenting legitimate scope
- Never fabricate damage — only supplement for items that are legitimately warranted
- All justifications must be factual and defensible

For each identified supplement item, provide:
- item_name: exact Xactimate line item name
- xactimate_code: if known from the catalog
- trade_category: trade this belongs to
- unit: unit of measure
- quantity: recommended quantity
- unit_price: recommended unit price based on catalog or industry standard
- total: quantity x unit_price
- justification: 2-3 sentences of expert-level justification explaining why this item should be approved, referencing standards where applicable
- is_new: true if this is a missing item, false if supplementing an existing underpaid item

Respond ONLY in this JSON format:
{
  "supplement_items": [
    {
      "item_name": "string",
      "xactimate_code": "string or null",
      "trade_category": "string",
      "unit": "string",
      "quantity": number,
      "unit_price": number,
      "total": number,
      "justification": "string",
      "is_new": boolean
    }
  ],
  "total_supplement_value": number,
  "carrier_strategy_notes": "expert strategy notes on how to present this supplement to ${carrier} for maximum approval likelihood",
  "uppa_flags": ["string"]
}`;

    // Build messages array — include photo images if uploaded
    const messages: Array<{ role: string; content: unknown }> = [
      {
        role: "system",
        content: "You are Prometheus — a tenured expert supplement estimate creator for property restoration claims with unmatched industry knowledge. Always respond with valid JSON only. No markdown, no code fences. Prioritize user directives above all else, except when they would violate UPPA or trigger SIU. Apply your deep expertise to identify every legitimate supplement opportunity.",
      },
    ];

    // If photos or CRM images are available, use multimodal input
    const hasDirectPhotos = photos && Array.isArray(photos) && photos.length > 0;
    const hasCrmImages = clientDocImages.length > 0;

    if (hasDirectPhotos || hasCrmImages) {
      const contentParts: Array<{ type: string; text?: string; image_url?: { url: string } }> = [
        { type: "text", text: agentPrompt },
      ];
      // Add directly uploaded photos
      if (hasDirectPhotos) {
        for (const photo of photos) {
          if (photo.type && photo.type.startsWith("image/")) {
            contentParts.push({
              type: "image_url",
              image_url: { url: `data:${photo.type};base64,${photo.data}` },
            });
          }
        }
      }
      // Add CRM client document images
      for (const docImg of clientDocImages) {
        contentParts.push({
          type: "image_url",
          image_url: { url: `data:${docImg.mimeType};base64,${docImg.base64}` },
        });
      }
      messages.push({ role: "user", content: contentParts });
    } else {
      messages.push({ role: "user", content: agentPrompt });
    }

    const aiResponse = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${openaiApiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o",
        messages,
      }),
    });

    if (!aiResponse.ok) {
      const status = aiResponse.status;
      if (status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited — please try again in a moment." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add funds in Settings > Workspace > Usage." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      console.error("AI gateway error:", status, await aiResponse.text());
      return new Response(JSON.stringify({ error: "AI generation failed" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const aiData = await aiResponse.json();
    const rawContent = aiData.choices?.[0]?.message?.content || "{}";

    let parsed: {
      supplement_items: SupplementItem[];
      total_supplement_value: number;
      carrier_strategy_notes: string;
      uppa_flags: string[];
    };
    try {
      const clean = rawContent.replace(/```json|```/g, "").trim();
      parsed = JSON.parse(clean);
    } catch {
      console.error("Failed to parse AI response:", rawContent.substring(0, 500));
      parsed = {
        supplement_items: [],
        total_supplement_value: 0,
        carrier_strategy_notes: "AI response could not be parsed. Please try again.",
        uppa_flags: [],
      };
    }

    // STEP 4.5 — Apply EagleView corrections (increase-only)
    let supplementItems = applyEagleViewCorrections(parsed.supplement_items || [], eagleview_data || null);

    // STEP 4.6 — FAILSAFE: Filter out any items that would reduce RCV (unless user allowed it)
    const { filteredItems, removedItems } = enforceRcvIncrease(materials, supplementItems, totalPaid, !!allow_decrease);
    supplementItems = filteredItems;

    const finalSupplementValue = supplementItems.reduce((sum, i) => sum + i.total, 0);

    // Build the combined estimate: original items + supplement items
    const originalItems = materials.map((m) => ({
      item_name: m.item,
      xactimate_code: null,
      trade_category: m.trade,
      unit: "EA",
      quantity: m.quantity,
      unit_price: m.unitCost,
      total: m.totalCost || m.quantity * m.unitCost,
      justification: "Original carrier estimate line item",
      is_original: true,
      line_number: m.lineNumber || null,
    }));

    // STEP 5 — Save the result
    const { data: atlantisRecord, error: insertError } = await supabase
      .from("atlantis_supplements")
      .insert({
        user_id: user.id,
        company_id: companyId,
        source_job_id: job_id,
        client_id: client_id || null,
        carrier,
        status: "complete",
        input_summary: {
          title: job.title,
          items_paid: materials.length,
          total_paid: totalPaid,
          customer_name: structuredResult?.customerName || "",
          address: structuredResult?.address || "",
          eagleview_used: !!eagleview_data,
          removed_items: removedItems,
        },
        line_items: {
          original_items: originalItems,
          supplement_items: supplementItems,
        },
        justification_language: {
          strategy: parsed.carrier_strategy_notes,
          uppa_flags: parsed.uppa_flags,
        },
        total_supplement_value: finalSupplementValue,
      })
      .select()
      .single();

    if (insertError) {
      console.error("Failed to save atlantis supplement:", insertError);
      return new Response(JSON.stringify({ error: "Failed to save supplement" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        supplement: atlantisRecord,
        failsafe_report: {
          items_removed: removedItems.length,
          removed_details: removedItems,
          original_total: totalPaid,
          supplement_total: finalSupplementValue,
          new_combined_total: totalPaid + finalSupplementValue,
        },
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (err) {
    console.error("atlantis-generate error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
