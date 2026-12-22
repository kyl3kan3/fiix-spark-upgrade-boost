import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";
import { corsHeadersForRequest } from "../_shared/cors.ts";
import { confirmedEmail } from "../_shared/contact.ts";
import { claimDailySlot } from "../_shared/dailyLimit.ts";
import { sendTemplateEmailWithLog } from "../_shared/transactional-email-templates/send-with-log.ts";


// Fixed internal recipient — never accepted from the client to prevent
// abuse of the verified sending domain for arbitrary recipients.
const INTERNAL_RECIPIENT = "Kyle@decent4.com";

// Single source of truth on the server. Keep in sync with `TRIAL_DAYS`
// in src/constants/trial.ts and the Paddle price trial_period settings.
const TRIAL_DAYS = 7;

interface Body {
  company?: string;
  companyId?: string;
}

const escape = (s: string) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

Deno.serve(async (req) => {
  const corsHeaders = corsHeadersForRequest(req);
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !anonKey || !serviceKey) {
      return new Response(JSON.stringify({ error: "Server misconfigured" }), {
        status: 500,
        headers: { ...corsHeadersForRequest(req), "Content-Type": "application/json" },
      });
    }

    const authHeader = req.headers.get("authorization") ?? "";
    const jwt = authHeader.replace("Bearer ", "").trim();
    if (!jwt) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeadersForRequest(req), "Content-Type": "application/json" },
      });
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: `Bearer ${jwt}` } },
      auth: { persistSession: false },
    });
    const { data: userData, error: userError } = await userClient.auth.getUser(jwt);
    const user = userData?.user;
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeadersForRequest(req), "Content-Type": "application/json" },
      });
    }

    let body: Body = {};
    try { body = await req.json(); } catch { /* allow empty */ }
    const company = String(body.company ?? "").slice(0, 200);
    const companyId = String(body.companyId ?? "").slice(0, 64);

    // Load profile server-side so we never trust client-supplied identity.
    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
    // Each account starts one trial, so a few calls a day covers retries.
    if (!(await claimDailySlot(admin, "trial-signup", user.id, 3))) {
      return new Response(JSON.stringify({ error: "Already sent" }), {
        status: 429,
        headers: { ...corsHeadersForRequest(req), "Content-Type": "application/json" },
      });
    }
    const { data: profile } = await admin
      .from("profiles")
      .select("first_name,last_name,phone_number")
      .eq("id", user.id)
      .maybeSingle();

    const fullName = `${profile?.first_name ?? ""} ${profile?.last_name ?? ""}`.trim();
    const userEmail = confirmedEmail(user) ?? "";
    const trialEndsAt = new Date(Date.now() + TRIAL_DAYS * 86_400_000).toISOString();
    const html = `
      <p>A new company just started a MaintenEase trial.</p>
      <ul>
        <li><strong>Company:</strong> ${escape(company)}</li>
        <li><strong>Name:</strong> ${escape(fullName)}</li>
        <li><strong>Email:</strong> ${escape(userEmail)}</li>
        <li><strong>Phone:</strong> ${escape(profile?.phone_number ?? "")}</li>
        <li><strong>Company ID:</strong> ${escape(companyId)}</li>
        <li><strong>Trial length:</strong> ${TRIAL_DAYS} days</li>
        <li><strong>When:</strong> ${escape(new Date().toISOString())}</li>
      </ul>
    `;

    // 1) Internal ops notification.
    try {
      await sendTemplateEmailWithLog("generic", INTERNAL_RECIPIENT, {
        idempotencyKey: `trial-signup-${companyId || user.id}`,
        templateData: {
          subject: `New trial signup: ${company}`,
          preheader: `${company} just started a trial`,
          html,
        },
      });
    } catch (err) {
      console.error("notify-trial-signup internal notification failed", err);
      return new Response(JSON.stringify({ success: false }), {
        status: 500,
        headers: { ...corsHeadersForRequest(req), "Content-Type": "application/json" },
      });
    }

    // 2) Confirmation email to the new trial user. Fire-and-forget — never
    //    block the response on the welcome email.
    if (userEmail) {
      sendTemplateEmailWithLog("trial-start", userEmail, {
        idempotencyKey: `trial-start-${companyId || user.id}`,
        templateData: {
          firstName: profile?.first_name ?? undefined,
          companyName: company,
          trialDays: TRIAL_DAYS,
          trialEndsAt,
          appUrl: "https://maintenease.com/dashboard",
        },
      }).catch((err) => console.error("trial-start email failed", err));
    }


    return new Response(JSON.stringify({ success: true, trialDays: TRIAL_DAYS, trialEndsAt }), {
      status: 200,
      headers: { ...corsHeadersForRequest(req), "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("notify-trial-signup error", err);
    return new Response(JSON.stringify({ success: false }), {
      status: 500,
      headers: { ...corsHeadersForRequest(req), "Content-Type": "application/json" },
    });
  }
});