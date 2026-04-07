import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  try {
    const { token, user_id, action } = await req.json();

    if (!token) throw new Error("Token required");

    const { data: invite, error } = await supabase
      .from("beta_invites")
      .select("*")
      .eq("invite_token", token)
      .single();

    if (error || !invite) {
      return new Response(JSON.stringify({ error: "Invalid or expired invite link." }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (invite.status === "revoked") {
      return new Response(JSON.stringify({ error: "This invite has been revoked." }), {
        status: 410,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (new Date(invite.expires_at) < new Date()) {
      return new Response(JSON.stringify({ error: "This invite has expired." }), {
        status: 410,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "validate") {
      return new Response(
        JSON.stringify({
          valid: true,
          email: invite.email,
          modules: invite.modules,
          expires_at: invite.expires_at,
          status: invite.status,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (action === "activate") {
      if (!user_id) throw new Error("user_id required for activation");

      if (invite.status === "accepted") {
        return new Response(
          JSON.stringify({ success: true, message: "Already activated" }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const { error: updateError } = await supabase
        .from("beta_invites")
        .update({
          status: "accepted",
          accepted_at: new Date().toISOString(),
          user_id,
          updated_at: new Date().toISOString(),
        })
        .eq("id", invite.id);

      if (updateError) throw updateError;

      return new Response(
        JSON.stringify({ success: true, message: "Beta access activated!" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    throw new Error("Invalid action. Use 'validate' or 'activate'.");
  } catch (error) {
    console.error("Accept beta invite error:", error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Unexpected error",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
