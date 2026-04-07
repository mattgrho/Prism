import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    // Authenticate the caller
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ success: false, error: "Not authenticated" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ success: false, error: "Not authenticated" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Verify caller is master admin
    const { data: masterData } = await supabase
      .from("master_admin")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!masterData) {
      return new Response(JSON.stringify({ success: false, error: "Only Master Admin can perform this action" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { action, target_id } = await req.json();

    if (!target_id) {
      return new Response(JSON.stringify({ success: false, error: "target_id is required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "delete_user") {
      // Prevent deleting self
      if (target_id === user.id) {
        return new Response(JSON.stringify({ success: false, error: "Cannot delete your own account" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Delete all user data in order (foreign key safe)
      await supabase.from("kronos_messages").delete().in(
        "session_id",
        (await supabase.from("kronos_sessions").select("id").eq("user_id", target_id)).data?.map(s => s.id) || []
      );
      await supabase.from("kronos_sessions").delete().eq("user_id", target_id);
      await supabase.from("admin_pins").delete().eq("user_id", target_id);
      await supabase.from("user_roles").delete().eq("user_id", target_id);
      await supabase.from("user_companies").delete().eq("user_id", target_id);
      await supabase.from("supplement_estimates").delete().eq("user_id", target_id);
      await supabase.from("retail_proposals").delete().eq("user_id", target_id);
      await supabase.from("jobs").delete().eq("user_id", target_id);
      await supabase.from("scope_summary_templates").delete().eq("user_id", target_id);
      await supabase.from("profiles").delete().eq("id", target_id);

      // Delete from auth.users
      const { error: authError } = await supabase.auth.admin.deleteUser(target_id);
      if (authError) {
        console.error("Error deleting auth user:", authError);
        return new Response(JSON.stringify({ success: false, error: `Failed to delete auth user: ${authError.message}` }), {
          status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "delete_company") {
      // Delete all related data
      await supabase.from("custom_trades").delete().eq("company_id", target_id);
      await supabase.from("labor_adjustments").delete().eq("company_id", target_id);
      
      // Delete price list items first, then price lists
      const { data: priceLists } = await supabase.from("price_lists").select("id").eq("company_id", target_id);
      if (priceLists && priceLists.length > 0) {
        const plIds = priceLists.map(pl => pl.id);
        await supabase.from("price_list_items").delete().in("price_list_id", plIds);
        await supabase.from("price_lists").delete().eq("company_id", target_id);
      }

      await supabase.from("xactimate_catalog_items").delete().eq("company_id", target_id);
      await supabase.from("scope_summary_templates").delete().eq("company_id", target_id);
      await supabase.from("user_companies").delete().eq("company_id", target_id);
      await supabase.from("pending_invites").delete().eq("company_id", target_id);
      await supabase.from("supplement_estimates").delete().eq("company_id", target_id);
      await supabase.from("retail_proposals").delete().eq("company_id", target_id);

      // Delete company logo from storage
      const { data: company } = await supabase.from("companies").select("logo_path").eq("id", target_id).maybeSingle();
      if (company?.logo_path) {
        await supabase.storage.from("company-logos").remove([company.logo_path]);
      }

      const { error: deleteError } = await supabase.from("companies").delete().eq("id", target_id);
      if (deleteError) {
        return new Response(JSON.stringify({ success: false, error: deleteError.message }), {
          status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ success: false, error: "Invalid action" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    return new Response(JSON.stringify({ success: false, error: (error as Error).message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
