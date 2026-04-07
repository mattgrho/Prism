import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: { user }, error } = await supabase.auth.getUser(
      authHeader?.replace("Bearer ", "") ?? ""
    );

    if (error || !user) {
      return new Response(JSON.stringify({ is_beta: false, modules: [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check by user_id first
    const { data: invite } = await supabase
      .from("beta_invites")
      .select("modules, expires_at, status")
      .eq("user_id", user.id)
      .eq("status", "accepted")
      .single();

    let activeInvite = invite;

    if (!activeInvite) {
      // Fallback: check by email
      const { data: emailInvite } = await supabase
        .from("beta_invites")
        .select("modules, expires_at, status, id")
        .eq("email", user.email!)
        .eq("status", "accepted")
        .single();

      if (emailInvite) {
        // Link user_id for future lookups
        await supabase
          .from("beta_invites")
          .update({ user_id: user.id, updated_at: new Date().toISOString() })
          .eq("id", emailInvite.id);
        activeInvite = emailInvite;
      }
    }

    if (!activeInvite) {
      return new Response(JSON.stringify({ is_beta: false, modules: [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check expiration
    if (new Date(activeInvite.expires_at) < new Date()) {
      return new Response(
        JSON.stringify({ is_beta: false, expired: true, modules: [] }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({
        is_beta: true,
        modules: activeInvite.modules,
        expires_at: activeInvite.expires_at,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Beta access check error:", error);
    return new Response(JSON.stringify({ is_beta: false, modules: [] }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
