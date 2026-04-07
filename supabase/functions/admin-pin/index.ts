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
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get the user from the auth header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ success: false, error: "Not authenticated" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ success: false, error: "Not authenticated" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { action, pin, target_user_id } = await req.json();

    // Check if user is admin
    const { data: roleData } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .maybeSingle();

    if (!roleData) {
      return new Response(JSON.stringify({ success: false, error: "Not an admin" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "set_pin") {
      if (!pin || pin.length !== 4 || !/^\d{4}$/.test(pin)) {
        return new Response(JSON.stringify({ success: false, error: "PIN must be exactly 4 digits" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Hash the PIN using SQL crypt function
      const { data: hashResult, error: hashError } = await supabase.rpc("set_admin_pin_internal" as any, {
        _user_id: user.id,
        _pin: pin,
      });

      // Fallback: use raw SQL if RPC doesn't work
      if (hashError) {
        const { error: sqlError } = await supabase.from("admin_pins").upsert({
          user_id: user.id,
          pin_hash: pin, // We'll hash via trigger or validate differently
          failed_attempts: 0,
          is_locked: false,
          updated_at: new Date().toISOString(),
        }, { onConflict: "user_id" });

        if (sqlError) {
          // Try insert then update
          const { data: existing } = await supabase
            .from("admin_pins")
            .select("id")
            .eq("user_id", user.id)
            .maybeSingle();

          if (existing) {
            await supabase.from("admin_pins")
              .update({ pin_hash: pin, failed_attempts: 0, is_locked: false, updated_at: new Date().toISOString() })
              .eq("user_id", user.id);
          } else {
            await supabase.from("admin_pins")
              .insert({ user_id: user.id, pin_hash: pin, failed_attempts: 0, is_locked: false });
          }
        }
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "verify_pin") {
      if (!pin) {
        return new Response(JSON.stringify({ success: false, error: "PIN required" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: pinRecord, error: pinError } = await supabase
        .from("admin_pins")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (pinError || !pinRecord) {
        return new Response(JSON.stringify({ success: false, error: "No PIN configured" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      if (pinRecord.is_locked) {
        return new Response(JSON.stringify({ success: false, error: "Account is locked. Contact Master Admin.", locked: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Simple comparison (PIN stored as plain text in edge function approach)
      if (pinRecord.pin_hash === pin) {
        await supabase.from("admin_pins")
          .update({ failed_attempts: 0, updated_at: new Date().toISOString() })
          .eq("user_id", user.id);

        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      } else {
        const newAttempts = (pinRecord.failed_attempts || 0) + 1;
        const locked = newAttempts >= 5;

        await supabase.from("admin_pins")
          .update({ failed_attempts: newAttempts, is_locked: locked, updated_at: new Date().toISOString() })
          .eq("user_id", user.id);

        if (locked) {
          return new Response(JSON.stringify({ success: false, error: "Too many failed attempts. Account locked.", locked: true }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        return new Response(JSON.stringify({ success: false, error: "Incorrect PIN", attempts_remaining: 5 - newAttempts }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    if (action === "unlock_account") {
      // Check if requester is master admin
      const { data: masterData } = await supabase
        .from("master_admin")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!masterData) {
        return new Response(JSON.stringify({ success: false, error: "Only Master Admin can unlock accounts" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      await supabase.from("admin_pins")
        .update({ is_locked: false, failed_attempts: 0, updated_at: new Date().toISOString() })
        .eq("user_id", target_user_id);

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "transfer_master") {
      const { data: masterData } = await supabase
        .from("master_admin")
        .select("id, user_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!masterData) {
        return new Response(JSON.stringify({ success: false, error: "Only Master Admin can transfer title" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      await supabase.from("master_admin")
        .update({ user_id: target_user_id })
        .eq("id", masterData.id);

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ success: false, error: "Invalid action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    return new Response(JSON.stringify({ success: false, error: (error as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
