import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const ADMIN_EMAIL = "mattg@linearroofing.com";

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Verify caller is admin
    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader?.replace("Bearer ", "") ?? ""
    );
    if (authError || !user || user.email !== ADMIN_EMAIL) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { email, modules, expires_at, notes } = await req.json();

    if (!email || !modules || !Array.isArray(modules) || modules.length === 0) {
      throw new Error("email and modules[] are required");
    }
    if (!expires_at) throw new Error("expires_at is required");

    const validModules = ["extracta", "axiom", "kratos_gpt", "prometheus"];
    for (const m of modules) {
      if (!validModules.includes(m)) throw new Error(`Invalid module: ${m}`);
    }

    // Check if invite already exists
    const { data: existing } = await supabase
      .from("beta_invites")
      .select("id, status")
      .eq("email", email.toLowerCase())
      .neq("status", "revoked")
      .maybeSingle();

    if (existing) {
      throw new Error("An active invite already exists for this email. Revoke it first.");
    }

    // Create invite record
    const { data: invite, error: insertError } = await supabase
      .from("beta_invites")
      .insert({
        email: email.toLowerCase(),
        modules,
        expires_at,
        notes: notes ?? null,
        invited_by: ADMIN_EMAIL,
        status: "pending",
      })
      .select()
      .single();

    if (insertError) throw insertError;

    // Send invite email via Resend
    const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
    const appUrl = Deno.env.get("APP_URL") ?? "https://arcaneprism.lovable.app";
    const inviteUrl = `${appUrl}/beta-invite?token=${invite.invite_token}`;

    const moduleLabels: Record<string, string> = {
      extracta: "Extracta (Estimate Parser)",
      axiom: "Axiom (Proposals & Supplements)",
      kratos_gpt: "Kratos GPT (AI Adjuster Simulator)",
      prometheus: "Prometheus (Autonomous Supplement Agent)",
    };

    const expiresFormatted = new Date(expires_at).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    const moduleListHtml = modules
      .map((m: string) => `<li style="padding: 6px 0; color: #E5E5E5;">${moduleLabels[m] || m}</li>`)
      .join("");

    const emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Prism Intelligence <noreply@estigrab.com>",
        to: [email.toLowerCase()],
        subject: "You're invited to beta test Prism",
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <style>
              body { font-family: 'Arial', sans-serif; line-height: 1.6; color: #E5E5E5; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: #0A1628; color: #ffffff; padding: 30px 20px; text-align: center; border-radius: 8px 8px 0 0; border-bottom: 3px solid #2563EB; }
              .content { background-color: #0F1D32; padding: 30px; border-radius: 0 0 8px 8px; }
              .button { display: inline-block; background: #2563EB; color: #ffffff; padding: 14px 32px; text-decoration: none; border-radius: 6px; margin: 20px 0; font-weight: bold; font-size: 16px; }
              .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #888; }
              .module-box { background-color: #0A1628; padding: 15px 20px; border-radius: 6px; margin: 15px 0; border-left: 3px solid #2563EB; }
            </style>
          </head>
          <body style="background-color: #060E1A;">
            <div class="container">
              <div class="header">
                <h1 style="margin: 0; font-size: 28px; letter-spacing: 3px;">PRISM</h1>
                <p style="margin: 8px 0 0 0; font-size: 14px; color: #93A3B8;">Claims Intelligence Platform</p>
              </div>
              <div class="content">
                <h2 style="color: #2563EB; margin-top: 0;">You're invited to beta test Prism</h2>
                <p>You've been selected for early access to Prism — the claims intelligence platform for restoration professionals.</p>
                
                <div class="module-box">
                  <p style="margin: 0 0 8px 0; color: #2563EB; font-weight: bold;">Your Access Includes:</p>
                  <ul style="margin: 0; padding-left: 20px; list-style: none;">
                    ${moduleListHtml}
                  </ul>
                </div>
                
                <p style="color: #93A3B8;">Beta access expires: <strong style="color: #ffffff;">${expiresFormatted}</strong></p>
                
                <p style="text-align: center;">
                  <a href="${inviteUrl}" class="button">Accept Invite & Create Account →</a>
                </p>
                
                <p style="font-size: 12px; color: #666; margin-top: 20px;">This invite link is unique to you. Do not share it.</p>
                <p style="font-size: 12px; color: #666;">If you didn't expect this email, you can ignore it.</p>
              </div>
              <div class="footer">
                <p>Prism Intelligence LLC</p>
                <p style="font-size: 10px; color: #555;">The only real lens for any restoration project.</p>
              </div>
            </div>
          </body>
          </html>
        `,
      }),
    });

    if (!emailResponse.ok) {
      const emailErr = await emailResponse.text();
      console.error("Resend error:", emailErr);
      return new Response(
        JSON.stringify({
          success: true,
          invite_id: invite.id,
          invite_token: invite.invite_token,
          warning: "Invite created but email delivery failed. Send manually.",
          invite_url: inviteUrl,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        invite_id: invite.id,
        message: `Invite sent to ${email}`,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Invite error:", error);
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
