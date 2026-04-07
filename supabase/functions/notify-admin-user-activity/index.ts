import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface NotifyAdminRequest {
  event_type: "signup" | "first_login";
  user_email: string;
  user_name?: string;
  company_name?: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { event_type, user_email, user_name, company_name }: NotifyAdminRequest = await req.json();

    console.log(`Processing admin notification for ${event_type}: ${user_email}`);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { data: adminRoles, error: rolesError } = await supabase
      .from("user_roles")
      .select("user_id")
      .eq("role", "admin");

    if (rolesError) {
      console.error("Error fetching admin roles:", rolesError);
      throw new Error("Failed to fetch admin roles");
    }

    const adminUserIds = adminRoles?.map(r => r.user_id) || [];
    
    const { data: admins, error: profilesError } = await supabase
      .from("profiles")
      .select("email")
      .in("id", adminUserIds);

    if (profilesError) {
      console.error("Error fetching admin profiles:", profilesError);
      throw new Error("Failed to fetch admin profiles");
    }

    const adminEmails = admins?.map(a => a.email).filter(Boolean) || [];
    
    if (adminEmails.length === 0) {
      console.log("No admin emails found, skipping notification");
      return new Response(JSON.stringify({ message: "No admins to notify" }), {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    console.log(`Sending ${event_type} notification to admins:`, adminEmails);

    const displayName = user_name || user_email;
    const companyInfo = company_name ? ` from ${company_name}` : "";

    let subject: string;
    let htmlContent: string;

    if (event_type === "signup") {
      subject = `⚡ New User Signup: ${displayName}`;
      htmlContent = `
        <div style="font-family: 'Montserrat', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #060E1A;">
          <div style="background: #0A1628; padding: 30px; border-radius: 12px 12px 0 0; text-align: center; border-bottom: 2px solid #2563EB;">
            <h1 style="color: #ffffff; margin: 0; font-size: 24px; letter-spacing: 3px;">ARCANE</h1>
            <p style="color: #93A3B8; margin: 5px 0 0; font-size: 12px;">New User Signup</p>
          </div>
          <div style="background: #0F1D32; padding: 30px; border-radius: 0 0 12px 12px;">
            <p style="font-size: 16px; color: #a0a0a0; margin-bottom: 20px;">
              A new user has signed up for Arcane:
            </p>
            <div style="background: #0A1628; padding: 20px; border-radius: 8px; border-left: 4px solid #2563EB;">
              <p style="margin: 0 0 10px 0; color: #e0e0e0;"><strong style="color: #2563EB;">Name:</strong> ${displayName}</p>
              <p style="margin: 0 0 10px 0; color: #e0e0e0;"><strong style="color: #2563EB;">Email:</strong> ${user_email}</p>
              ${company_name ? `<p style="margin: 0; color: #e0e0e0;"><strong style="color: #2563EB;">Company:</strong> ${company_name}</p>` : ""}
            </div>
            <p style="font-size: 14px; color: #707070; margin-top: 20px;">
              This user was invited and has now completed their registration.
            </p>
          </div>
        </div>
      `;
    } else {
      subject = `⚡ First Login: ${displayName}`;
      htmlContent = `
        <div style="font-family: 'Montserrat', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #060E1A;">
          <div style="background: #0A1628; padding: 30px; border-radius: 12px 12px 0 0; text-align: center; border-bottom: 2px solid #3B82F6;">
            <h1 style="color: #ffffff; margin: 0; font-size: 24px; letter-spacing: 3px;">ARCANE</h1>
            <p style="color: #93A3B8; margin: 5px 0 0; font-size: 12px;">User First Login</p>
          </div>
          <div style="background: #0F1D32; padding: 30px; border-radius: 0 0 12px 12px;">
            <p style="font-size: 16px; color: #a0a0a0; margin-bottom: 20px;">
              A user has logged in to Arcane for the first time:
            </p>
            <div style="background: #0A1628; padding: 20px; border-radius: 8px; border-left: 4px solid #3B82F6;">
              <p style="margin: 0 0 10px 0; color: #e0e0e0;"><strong style="color: #3B82F6;">Name:</strong> ${displayName}</p>
              <p style="margin: 0 0 10px 0; color: #e0e0e0;"><strong style="color: #3B82F6;">Email:</strong> ${user_email}</p>
              ${company_name ? `<p style="margin: 0; color: #e0e0e0;"><strong style="color: #3B82F6;">Company:</strong> ${company_name}</p>` : ""}
            </div>
            <p style="font-size: 14px; color: #707070; margin-top: 20px;">
              This user is now actively using the platform.
            </p>
          </div>
        </div>
      `;
    }

    const emailResponse = await resend.emails.send({
      from: "Arcane <noreply@estigrab.com>",
      to: adminEmails,
      subject: subject,
      html: htmlContent,
    });

    console.log("Admin notification email sent successfully:", emailResponse);

    return new Response(JSON.stringify(emailResponse), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    console.error("Error in notify-admin-user-activity function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
