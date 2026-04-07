import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.2";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));
const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface InvitationEmailRequest {
  email: string;
  firstName: string;
  lastName: string;
  company: string;
  invitedBy: string;
  appUrl: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, firstName, lastName, company, invitedBy, appUrl }: InvitationEmailRequest = await req.json();

    const displayName = firstName && lastName ? `${firstName} ${lastName}` : 'there';
    
    console.log(`Sending invitation email to: ${displayName} (${email}), company: ${company}, invited by: ${invitedBy}`);

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const { data: adminRoles, error: rolesError } = await supabase
      .from("user_roles")
      .select("user_id")
      .eq("role", "admin");

    let adminEmails: string[] = [];
    if (!rolesError && adminRoles && adminRoles.length > 0) {
      const adminUserIds = adminRoles.map(r => r.user_id);
      const { data: adminProfiles, error: profilesError } = await supabase
        .from("profiles")
        .select("email")
        .in("id", adminUserIds);
      
      if (!profilesError && adminProfiles) {
        adminEmails = adminProfiles
          .map(p => p.email)
          .filter(e => e && e.toLowerCase() !== email.toLowerCase());
      }
    }

    console.log(`CC'ing ${adminEmails.length} admin(s): ${adminEmails.join(", ")}`);

    const emailResponse = await resend.emails.send({
      from: "Prism Intelligence <noreply@estigrab.com>",
      to: [email],
      cc: adminEmails.length > 0 ? adminEmails : undefined,
      subject: "You've been invited to Prism — Claims Intelligence Platform",
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: 'Montserrat', Arial, sans-serif; line-height: 1.6; color: #E5E5E5; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #0A1628; color: #2563EB; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; border-bottom: 3px solid #2563EB; }
            .content { background-color: #0F1D32; padding: 30px; border-radius: 0 0 8px 8px; }
            .button { display: inline-block; background: #2563EB; color: #ffffff; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; font-weight: bold; }
            .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #888; }
            .highlight { background-color: #0A1628; padding: 15px; border-radius: 5px; margin: 15px 0; border-left: 3px solid #2563EB; }
          </style>
        </head>
        <body style="background-color: #060E1A;">
          <div class="container">
            <div class="header">
              <h1 style="margin: 0; font-size: 28px; color: #ffffff;">PRISM</h1>
              <p style="margin: 5px 0 0 0; font-size: 14px; color: #93A3B8;">Claims Intelligence Platform</p>
            </div>
            <div class="content">
              <h2 style="color: #2563EB;">Welcome, ${displayName}!</h2>
              <p>You have been invited by <strong style="color: #2563EB;">${invitedBy}</strong> to join Prism${company ? ` on behalf of <strong style="color: #2563EB;">${company}</strong>` : ''}.</p>
              <p>Prism helps contractors and restoration professionals quickly understand insurance estimates by trade. Analyze scope, build proposals, and get AI-powered guidance — all in one platform.</p>
              
              <div class="highlight">
                <p style="margin: 0; color: #2563EB;"><strong>Your Account Details:</strong></p>
                <p style="margin: 5px 0 0 0;">Email: <strong>${email}</strong></p>
                ${company ? `<p style="margin: 5px 0 0 0;">Company: <strong>${company}</strong></p>` : ''}
              </div>
              
              <p>Click the button below to create your account:</p>
              <p style="text-align: center;">
                <a href="${appUrl}" class="button">Create Your Account</a>
              </p>
              <p>When signing up, please use the email address above: <strong>${email}</strong></p>
              <p>If you have any questions, please contact your administrator.</p>
              <p>Best regards,<br><span style="color: #2563EB;">The Prism Intelligence Team</span></p>
            </div>
            <div class="footer">
              <p>This email was sent because someone invited you to join Prism.</p>
              <p style="font-size: 10px; color: #666;">&copy; 2026 Prism Intelligence LLC. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    });

    console.log("Invitation email sent successfully:", emailResponse);

    if (emailResponse.data?.id) {
      const supabase2 = createClient(supabaseUrl, supabaseServiceKey);
      const { error: updateError } = await supabase2
        .from("pending_invites")
        .update({
          email_id: emailResponse.data.id,
          email_status: "sent",
          email_status_updated_at: new Date().toISOString(),
        })
        .ilike("email", email);

      if (updateError) {
        console.error("Error updating email_id:", updateError);
      }
    }

    return new Response(JSON.stringify({ success: true, data: emailResponse }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
    console.error("Error sending invitation email:", errorMessage);
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
