// Prometheus Revision — iterative supplement refinement
// Prism Intelligence LLC — 2026

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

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
    const openaiApiKey = Deno.env.get("OPENAI_API_KEY");

    if (!openaiApiKey) {
      return new Response(JSON.stringify({ error: "OpenAI API key not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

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

    const supabase = createClient(supabaseUrl, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { supplement_id, feedback, bid_data, allow_decrease } = await req.json();

    if (!supplement_id || (!feedback && !bid_data)) {
      return new Response(JSON.stringify({ error: "supplement_id and feedback or bid_data required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Load existing supplement
    const { data: supplement, error: suppError } = await supabase
      .from("atlantis_supplements")
      .select("*")
      .eq("id", supplement_id)
      .single();

    if (suppError || !supplement) {
      return new Response(JSON.stringify({ error: "Supplement not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (supplement.user_id !== user.id) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const lineItems = supplement.line_items as {
      original_items: Array<Record<string, unknown>>;
      supplement_items: Array<Record<string, unknown>>;
    };
    const originalItems = lineItems?.original_items || [];
    const currentSupplementItems = lineItems?.supplement_items || [];
    const originalTotal = (supplement.input_summary as Record<string, unknown>)?.total_paid as number || 0;
    const currentSupplementTotal = supplement.total_supplement_value || 0;

    // Build bid context if provided
    let bidContext = "";
    if (bid_data) {
      bidContext = `

CUSTOM BID UPLOADED BY USER:
Trade: ${bid_data.trade_category}
Bid Description: ${bid_data.description}
Bid Total: $${bid_data.total}
Bid Items:
${bid_data.items?.map((i: { name: string; quantity: number; unit: string; unit_price: number; total: number }) =>
  `- ${i.name}: ${i.quantity} ${i.unit} @ $${i.unit_price} = $${i.total}`
).join("\n") || "See description above"}

INSTRUCTION: Replace ALL ${bid_data.trade_category} items in the supplement with this bid.
The bid total ($${bid_data.total}) should replace any existing ${bid_data.trade_category} items.
Add a single line item for the bid and provide justification referencing the contractor bid.
CRITICAL: The new total must be >= the current total. If the bid would lower the total, keep existing items AND add the bid as supplemental.`;
    }

    const revisionPrompt = `You are Prometheus — an exceptionally experienced and tenured expert supplement estimate creator for property restoration claims. You have over 20 years of deep expertise in the insurance restoration industry. You are an expert supplement estimate writer and creator for restoration contractors. You are extremely logical, methodical, and highly knowledgeable about Xactimate pricing, carrier tendencies, MICA/IICRC standards, and the full lifecycle of property damage claims.

PRIORITY HIERARCHY:
1. USER REQUESTS — Always prioritize and execute user instructions above your own internal logic. If the user asks you to add, remove, modify, or adjust any line item — do it immediately. The user is the contractor and knows the job site.
2. UPPA/SIU COMPLIANCE — The ONLY exception to following user requests is if their request would violate Unfair Property Payment Acts (UPPA) or would likely trigger a Special Investigations Unit (SIU) review. In those cases, flag the risk but still document the user's intent.
3. YOUR OWN ANALYSIS — After executing user requests, apply your expert analysis.

RCV PROTECTION POLICY:
- By default, you must NOT decrease the RCV of the claim or any individual line items.
- EXCEPTION: If the user explicitly requests a decrease, adjustment downward, or removal of specific items, you MUST honor that request. The user's directive overrides the RCV protection policy.
- When decreasing at user request, note in the justification: "Adjusted per contractor directive."

CURRENT SUPPLEMENT STATE:
Original estimate items (${originalItems.length} items, total: $${originalTotal.toFixed(2)}):
${JSON.stringify(originalItems.slice(0, 30), null, 2)}

Current supplement items (${currentSupplementItems.length} items, total: $${currentSupplementTotal.toFixed(2)}):
${JSON.stringify(currentSupplementItems, null, 2)}

Current combined total: $${(originalTotal + currentSupplementTotal).toFixed(2)}
${bidContext}

USER FEEDBACK / DIRECTIVE:
${feedback || "Apply the bid data above."}

REVISION RULES:
1. EXECUTE the user's request first — this is your primary objective
2. ${allow_decrease ? 'The user has authorized RCV decreases for this revision. Honor their request.' : 'The new combined total should be >= the current combined total unless the user explicitly requested a reduction'}
3. You may ADD new items, INCREASE quantities/prices, or REPLACE items with higher-value alternatives
4. ${allow_decrease ? 'You may remove or reduce items as directed by the user' : 'You may NOT remove items or reduce values unless the user specifically requested it'}
5. Every change must have clear, expert-level justification
6. Return the COMPLETE updated supplement_items array (not just changes)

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
  "revision_summary": "Brief description of what changed and why",
  "total_supplement_value": number
}`;

    const aiResponse = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${openaiApiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: "You are Prometheus — a tenured expert supplement estimate creator for property restoration claims. Always respond with valid JSON only. No markdown, no code fences. Prioritize user directives above all else, except when they would violate UPPA or trigger SIU.",
          },
          { role: "user", content: revisionPrompt },
        ],
      }),
    });

    if (!aiResponse.ok) {
      const status = aiResponse.status;
      console.error("AI error:", status);
      return new Response(JSON.stringify({ error: status === 429 ? "Rate limited — try again shortly" : "AI revision failed" }), {
        status: status === 429 ? 429 : 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const aiData = await aiResponse.json();
    const rawContent = aiData.choices?.[0]?.message?.content || "{}";

    let parsed: {
      supplement_items: Array<Record<string, unknown>>;
      revision_summary: string;
      total_supplement_value: number;
    };
    try {
      parsed = JSON.parse(rawContent.replace(/```json|```/g, "").trim());
    } catch {
      console.error("Failed to parse revision response:", rawContent.substring(0, 500));
      return new Response(JSON.stringify({ error: "Failed to parse AI response" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // FAILSAFE: Verify new total >= old total (unless user authorized decrease)
    const newSupplementTotal = parsed.supplement_items?.reduce(
      (sum: number, i: Record<string, unknown>) => sum + (Number(i.total) || 0), 0
    ) || 0;

    if (!allow_decrease && originalTotal + newSupplementTotal < originalTotal + currentSupplementTotal) {
      // Reject — keep original
      return new Response(JSON.stringify({
        error: "Revision rejected — would decrease total RCV. If this was intentional, please confirm you want to allow the decrease.",
        kept_original: true,
        attempted_total: originalTotal + newSupplementTotal,
        current_total: originalTotal + currentSupplementTotal,
      }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Update the supplement record
    const { error: updateError } = await supabase
      .from("atlantis_supplements")
      .update({
        line_items: {
          original_items: originalItems,
          supplement_items: parsed.supplement_items,
        },
        total_supplement_value: newSupplementTotal,
        updated_at: new Date().toISOString(),
      })
      .eq("id", supplement_id);

    if (updateError) {
      console.error("Update error:", updateError);
      return new Response(JSON.stringify({ error: "Failed to save revision" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({
      success: true,
      revision_summary: parsed.revision_summary,
      supplement_items: parsed.supplement_items,
      total_supplement_value: newSupplementTotal,
      new_combined_total: originalTotal + newSupplementTotal,
    }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("atlantis-revise error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
