import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, svix-id, svix-timestamp, svix-signature",
};

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

interface ResendWebhookEvent {
  type: string;
  created_at: string;
  data: {
    email_id: string;
    from: string;
    to: string[];
    subject: string;
    created_at: string;
  };
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const event: ResendWebhookEvent = await req.json();
    console.log("Received Resend webhook:", event.type, event.data?.email_id);

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Map Resend event types to our status
    let emailStatus: string;
    switch (event.type) {
      case "email.sent":
        emailStatus = "sent";
        break;
      case "email.delivered":
        emailStatus = "delivered";
        break;
      case "email.opened":
        emailStatus = "opened";
        break;
      case "email.bounced":
        emailStatus = "bounced";
        break;
      case "email.complained":
        emailStatus = "complained";
        break;
      case "email.delivery_delayed":
        emailStatus = "delayed";
        break;
      default:
        console.log("Unhandled event type:", event.type);
        return new Response(JSON.stringify({ received: true }), {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        });
    }

    // Update the pending_invites record with the email status
    const { error } = await supabase
      .from("pending_invites")
      .update({
        email_status: emailStatus,
        email_status_updated_at: new Date().toISOString(),
      })
      .eq("email_id", event.data.email_id);

    if (error) {
      console.error("Error updating email status:", error);
    } else {
      console.log(`Updated email ${event.data.email_id} status to: ${emailStatus}`);
    }

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Webhook error:", errorMessage);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
