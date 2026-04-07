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

interface ReminderRequest {
  appUrl: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { appUrl }: ReminderRequest = await req.json();
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

    console.log("Finding pending invites older than 3 days that haven't been opened...");

    const { data: pendingInvites, error: fetchError } = await supabase
      .from("pending_invites")
      .select("*")
      .eq("status", "pending")
      .lt("invited_at", threeDaysAgo.toISOString())
      .not("email_status", "eq", "opened");

    if (fetchError) {
      console.error("Error fetching pending invites:", fetchError);
      throw fetchError;
    }

    console.log(`Found ${pendingInvites?.length || 0} invites needing reminders`);

    if (!pendingInvites || pendingInvites.length === 0) {
      return new Response(
        JSON.stringify({ success: true, message: "No pending invites need reminders", count: 0 }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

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
        adminEmails = adminProfiles.map(p => p.email).filter(Boolean);
      }
    }

    console.log(`Will CC ${adminEmails.length} admin(s) on reminders`);

    const results = [];
    for (const invite of pendingInvites) {
      const displayName = invite.first_name && invite.last_name 
        ? `${invite.first_name} ${invite.last_name}` 
        : 'there';
      
      const ccList = adminEmails.filter(e => e.toLowerCase() !== invite.email.toLowerCase());
      
      console.log(`Sending reminder to ${invite.email}`);

      try {
        const emailResponse = await resend.emails.send({
          from: "Prism Intelligence <noreply@estigrab.com>",
          to: [invite.email],
          cc: ccList.length > 0 ? ccList : undefined,
          subject: "Reminder: Your Prism Invitation is Waiting",
          html: `
            <!DOCTYPE html>
            <html>
            <head>
              <style>
                body { font-family: 'Montserrat', Arial, sans-serif; line-height: 1.6; color: #E5E5E5; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: #0A1628; color: #ffffff; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; border-bottom: 3px solid #2563EB; }
                .content { background-color: #0F1D32; padding: 30px; border-radius: 0 0 8px 8px; }
                .button { display: inline-block; background: #2563EB; color: #ffffff; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; font-weight: bold; }
                .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #888; }
                .highlight { background-color: #0A1628; padding: 15px; border-radius: 5px; margin: 15px 0; border-left: 3px solid #2563EB; }
                .reminder-badge { background: #2563EB; color: #ffffff; padding: 5px 15px; border-radius: 20px; font-size: 12px; display: inline-block; margin-bottom: 15px; font-weight: bold; }
              </style>
            </head>
            <body style="background-color: #060E1A;">
              <div class="container">
                <div class="header">
                  <h1 style="margin: 0; font-size: 28px; color: #ffffff;">PRISM</h1>
                  <p style="margin: 5px 0 0 0; font-size: 14px; color: #93A3B8;">Claims Intelligence Platform</p>
                </div>
                <div class="content">
                  <span class="reminder-badge">Friendly Reminder</span>
                  <h2 style="color: #2563EB;">Hi ${displayName}!</h2>
                  <p>We noticed you haven't created your Prism account yet. Your invitation is still waiting for you!</p>
                  
                  <div class="highlight">
                    <p style="margin: 0; color: #2563EB;"><strong>Quick Benefits:</strong></p>
                    <ul style="margin: 10px 0 0 0; padding-left: 20px;">
                      <li>Break down insurance estimates by trade</li>
                      <li>Calculate ACV, RCV, depreciation instantly</li>
                      <li>Save time with AI-powered parsing</li>
                    </ul>
                  </div>
                  
                  <p style="text-align: center;">
                    <a href="${appUrl}" class="button">Create Your Account Now</a>
                  </p>
                  <p>Sign up using: <strong>${invite.email}</strong></p>
                  <p>Best regards,<br><span style="color: #2563EB;">The Prism Intelligence Team</span></p>
                </div>
                <div class="footer">
                  <p>This is a reminder about your pending Prism invitation.</p>
                  <p style="font-size: 10px; color: #666;">&copy; 2026 Prism Intelligence LLC. All rights reserved.</p>
                </div>
              </div>
            </body>
            </html>
          `,
        });

        if (emailResponse.data?.id) {
          await supabase
            .from("pending_invites")
            .update({
              email_id: emailResponse.data.id,
              email_status: "sent",
              email_status_updated_at: new Date().toISOString(),
            })
            .eq("id", invite.id);
        }

        results.push({ email: invite.email, success: true });
        console.log(`Reminder sent successfully to ${invite.email}`);
      } catch (emailError) {
        console.error(`Failed to send reminder to ${invite.email}:`, emailError);
        results.push({ email: invite.email, success: false, error: String(emailError) });
      }
    }

    const successCount = results.filter(r => r.success).length;
    console.log(`Sent ${successCount} of ${results.length} reminder emails`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Sent ${successCount} reminder emails`,
        count: successCount,
        results 
      }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
    console.error("Error in send-reminder-email:", errorMessage);
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
