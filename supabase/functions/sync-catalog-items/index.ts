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
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Create user-scoped client to verify auth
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

    const body = await req.json();
    const { job_id, supplement_estimate_id } = body;

    if (!job_id && !supplement_estimate_id) {
      return new Response(JSON.stringify({ error: "job_id or supplement_estimate_id required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Use service role for all DB operations
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    let materials: Array<{ item: string; quantity: number; unitCost: number; trade: string; lineNumber?: string }> = [];
    let address = "";
    let ownerUserId = "";
    let sourceId = "";
    let carrier = "";

    if (job_id) {
      // Fetch from jobs table
      const { data: job, error: jobError } = await supabase
        .from("jobs")
        .select("structured_result, user_id, client_id")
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

      ownerUserId = job.user_id;
      sourceId = job_id;
      const structuredResult = job.structured_result as { materials?: any[]; address?: string; carrier?: string };
      materials = structuredResult?.materials || [];
      address = structuredResult?.address || "";
      carrier = structuredResult?.carrier || "";

      // If no carrier in structured_result, try to find from client
      if (!carrier && job.client_id) {
        const { data: client } = await supabase
          .from("clients")
          .select("insurance_carrier")
          .eq("id", job.client_id)
          .maybeSingle();
        carrier = client?.insurance_carrier || "";
      }
    } else if (supplement_estimate_id) {
      // Fetch from supplement_estimates table
      const { data: estimate, error: estError } = await supabase
        .from("supplement_estimates")
        .select("line_items, user_id, customer_address, structured_result, insurance_carrier, client_id")
        .eq("id", supplement_estimate_id)
        .single();

      if (estError || !estimate) {
        return new Response(JSON.stringify({ error: "Supplement estimate not found" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      if (estimate.user_id !== user.id) {
        return new Response(JSON.stringify({ error: "Forbidden" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      ownerUserId = estimate.user_id;
      sourceId = supplement_estimate_id;
      address = estimate.customer_address || "";
      carrier = estimate.insurance_carrier || "";

      // Also try address from structured_result
      const sr = estimate.structured_result as { address?: string; carrier?: string } | null;
      if (!address && sr?.address) address = sr.address;
      if (!carrier && sr?.carrier) carrier = sr.carrier;

      // If no carrier, try from client
      if (!carrier && estimate.client_id) {
        const { data: client } = await supabase
          .from("clients")
          .select("insurance_carrier")
          .eq("id", estimate.client_id)
          .maybeSingle();
        carrier = client?.insurance_carrier || "";
      }

      // Convert supplement line items to materials format
      const lineItems = (estimate.line_items || []) as Array<{
        itemName?: string; item_name?: string; trade?: string;
        unitPrice?: number; unit_price?: number; lineNumber?: string;
        line_number?: string; quantity?: number;
      }>;
      materials = lineItems.map(li => ({
        item: li.itemName || li.item_name || "",
        quantity: li.quantity || 0,
        unitCost: li.unitPrice || li.unit_price || 0,
        trade: li.trade || "Miscellaneous",
        lineNumber: li.lineNumber || li.line_number || undefined,
      }));
    }

    if (!materials || materials.length === 0) {
      return new Response(JSON.stringify({ message: "No line items to sync", synced: 0 }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get user's company
    const { data: userCompany } = await supabase
      .from("user_companies")
      .select("company_id")
      .eq("user_id", ownerUserId)
      .limit(1)
      .single();

    if (!userCompany?.company_id) {
      return new Response(JSON.stringify({ error: "No company found for user" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const companyId = userCompany.company_id;

    // Get company state for fallback
    const { data: company } = await supabase
      .from("companies")
      .select("state")
      .eq("id", companyId)
      .single();

    const companyState = company?.state || "";

    // Valid US state codes for accurate extraction
    const US_STATES = new Set([
      "AL","AK","AZ","AR","CA","CO","CT","DE","FL","GA","HI","ID","IL","IN","IA",
      "KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ",
      "NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT",
      "VA","WA","WV","WI","WY","DC"
    ]);

    // Try to extract state from address, fall back to company state
    let jobState = companyState;
    const stateMatches = address.match(/\b([A-Z]{2})\b(?:\s+\d{5})?/g);
    if (stateMatches) {
      for (const match of stateMatches) {
        const code = match.trim().substring(0, 2);
        if (US_STATES.has(code)) {
          jobState = code;
          break;
        }
      }
    }

    let synced = 0;
    let updated = 0;

    for (const mat of materials) {
      if (!mat.item || mat.item.trim() === "") continue;

      const itemName = mat.item.trim();
      const tradeCategory = mat.trade || "Miscellaneous";
      const unitPrice = typeof mat.unitCost === "number" ? mat.unitCost : 0;
      const unit = "EA";
      const xactimateCode = mat.lineNumber || null;

      // Check if item already exists for this company + item_name + state
      const { data: existing } = await supabase
        .from("xactimate_catalog_items")
        .select("id, unit_price")
        .eq("company_id", companyId)
        .eq("item_name", itemName)
        .eq("state", jobState)
        .maybeSingle();

      if (existing) {
        // Update unit price if different
        if (existing.unit_price !== unitPrice) {
          const { error: updateErr } = await supabase
            .from("xactimate_catalog_items")
            .update({ unit_price: unitPrice })
            .eq("id", existing.id);
          if (updateErr) {
            console.error(`Failed to update catalog item ${existing.id}:`, updateErr.message);
          } else {
            updated++;
          }
        }
      } else {
        // Insert new item
        const { error: insertErr } = await supabase
          .from("xactimate_catalog_items")
          .insert({
            company_id: companyId,
            item_name: itemName,
            xactimate_code: xactimateCode,
            trade_category: tradeCategory,
            unit,
            unit_price: unitPrice,
            state: jobState,
            source_type: "extracta",
            source_id: sourceId,
            created_by: ownerUserId,
            is_blocked: false,
            carrier: carrier || null,
          });
        if (insertErr) {
          console.error(`Failed to insert catalog item "${itemName}":`, insertErr.message);
        } else {
          synced++;
        }
      }
    }

    console.log(`Catalog sync complete: ${synced} inserted, ${updated} updated for ${job_id ? 'job' : 'supplement'} ${sourceId}`);

    return new Response(
      JSON.stringify({ message: "Catalog sync complete", synced, updated }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("sync-catalog-items error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
