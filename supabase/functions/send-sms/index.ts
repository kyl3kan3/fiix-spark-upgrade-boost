
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { corsHeadersForRequest } from "../_shared/cors.ts";
import { northAmericanPhone } from "../_shared/contact.ts";
import { ALL_USERS, claimDailySlot } from "../_shared/dailyLimit.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";

// Sends the "Send test SMS" message from Settings to the phone number on the caller's profile.
// That number is not confirmed, so the text is fixed, the request body is ignored and sends are
// limited per day.
const TEST_MESSAGE = "MaintenEase test SMS ✅ Texting is working.";
const DAILY_LIMIT_PER_USER = 3;
const DAILY_LIMIT_OVERALL = 100;

const handler = async (req: Request): Promise<Response> => {
  const corsHeaders = corsHeadersForRequest(req);
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }
  const reply = (status: number, body: Record<string, unknown>) =>
    new Response(JSON.stringify(body), {
      status, headers: { "Content-Type": "application/json", ...corsHeaders },
    });

  try {
    // Require authenticated user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return reply(401, { success: false, error: "Unauthorized" });
    }
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
    );
    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userErr } = await supabase.auth.getUser(token);
    if (userErr || !userData?.user) {
      return reply(401, { success: false, error: "Unauthorized" });
    }
    const authUserId = userData.user.id;

    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!serviceKey) {
      return reply(500, { success: false, error: "Server misconfigured" });
    }
    const adminClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      serviceKey,
      { auth: { persistSession: false } },
    );
    const { data: profile } = await adminClient
      .from("profiles").select("phone_number").eq("id", authUserId).maybeSingle();
    const { data: prefs } = await adminClient
      .from("notification_preferences").select("phone_number").eq("user_id", authUserId).maybeSingle();
    const to = northAmericanPhone((profile as any)?.phone_number || (prefs as any)?.phone_number);
    if (!to) {
      return reply(400, { success: false, error: "Add a US or Canadian phone number to your profile first" });
    }

    // Send via Lovable Twilio connector gateway
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const TWILIO_API_KEY = Deno.env.get("TWILIO_API_KEY");
    const TWILIO_FROM_NUMBER = Deno.env.get("TWILIO_FROM_NUMBER");
    if (!LOVABLE_API_KEY || !TWILIO_API_KEY || !TWILIO_FROM_NUMBER) {
      throw new Error("Missing Twilio gateway configuration");
    }

    if (
      !(await claimDailySlot(adminClient, "sms-test", authUserId, DAILY_LIMIT_PER_USER)) ||
      !(await claimDailySlot(adminClient, "sms-test-overall", ALL_USERS, DAILY_LIMIT_OVERALL))
    ) {
      return reply(429, { success: false, error: "Test texts are used up for today. Try again tomorrow." });
    }

    const gwRes = await fetch("https://connector-gateway.lovable.dev/twilio/Messages.json", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "X-Connection-Api-Key": TWILIO_API_KEY,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ To: to, From: TWILIO_FROM_NUMBER, Body: TEST_MESSAGE }),
    });
    const data = await gwRes.json();
    if (!gwRes.ok) {
      throw new Error(`Twilio error [${gwRes.status}]: ${JSON.stringify(data)}`);
    }

    console.log("SMS sent successfully:", data.sid);

    return reply(200, { success: true, messageId: data.sid, to });
  } catch (error) {
    console.error("Error sending SMS:", error);
    return reply(500, { success: false, error: "An unexpected error occurred." });
  }
};

serve(handler);
