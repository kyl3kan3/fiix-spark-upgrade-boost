import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { corsHeadersForRequest } from "../_shared/cors.ts";
import { confirmedEmail, confirmedPhone } from "../_shared/contact.ts";
import { claimDailySlot } from "../_shared/dailyLimit.ts";
import { isInternalCall } from "../_shared/internalCall.ts";
import { isSuppressed } from "../_shared/suppression.ts";
import { sendTemplateEmailWithLog } from "../_shared/transactional-email-templates/send-with-log.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";
import { sendDailySummaries } from "./dailySummaries.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
const TWILIO_API_KEY = Deno.env.get("TWILIO_API_KEY");
const TWILIO_FROM_NUMBER = Deno.env.get("TWILIO_FROM_NUMBER");
/** Anyone can send a public request marked urgent, so each person gets a bounded number of emails and texts about them. */
const URGENT_REQUESTS_PER_DAY = 5;
const REPORT_SHARES_PER_DAY = 20;

const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false },
});

// Escape user-controlled values before interpolating into HTML email bodies
function esc(s: unknown): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

type Recipient = {
  user_id: string;
  email: string | null;
  email_enabled: boolean;
  sms_enabled: boolean;
  phone: string | null;
  company_id?: string | null;
};

async function getRecipient(userId: string): Promise<Recipient | null> {
  const { data: profile } = await admin
    .from("profiles")
    .select("id, company_id")
    .eq("id", userId)
    .maybeSingle();
  if (!profile) return null;

  const { data: prefs } = await admin
    .from("notification_preferences")
    .select("email_enabled, sms_enabled")
    .eq("user_id", userId)
    .maybeSingle();

  // Only message contacts the person has confirmed.
  const { data: auth, error: authError } = await admin.auth.admin.getUserById(userId);
  if (authError) console.error("Could not load contacts for", userId, authError);

  return {
    user_id: userId,
    email: confirmedEmail(auth?.user),
    email_enabled: prefs ? !!prefs.email_enabled : true,
    sms_enabled: prefs ? !!prefs.sms_enabled : false,
    phone: confirmedPhone(auth?.user),
    company_id: (profile as any).company_id || null,
  };
}

async function alreadySent(eventType: string, refId: string, userId: string): Promise<boolean> {
  const { data } = await admin
    .from("notification_dispatch_log")
    .select("id")
    .eq("event_type", eventType)
    .eq("reference_id", refId)
    .eq("recipient_id", userId)
    .maybeSingle();
  return !!data;
}

async function recordSent(eventType: string, refId: string, userId: string) {
  await admin
    .from("notification_dispatch_log")
    .insert({ event_type: eventType, reference_id: refId, recipient_id: userId });
}

/** Every alert appears in the app straight away. Email waits for the daily summary unless `urgentHtml` is set. */
async function deliver(opts: {
  userId: string;
  title: string;
  /** Plain text, shown in the app. */
  body: string;
  referenceId?: string;
  eventType: string;
  dedupeKey?: string;
  smsBody?: string;
  /** Escaped HTML for alerts that cannot wait until morning. */
  urgentHtml?: string;
}) {
  if (opts.dedupeKey) {
    if (await alreadySent(opts.eventType, opts.dedupeKey, opts.userId)) return;
  }

  const recipient = await getRecipient(opts.userId);
  if (!recipient) return;

  const copy = {
    user_id: opts.userId,
    title: opts.title,
    body: opts.body,
    reference_id: opts.referenceId,
    event_type: opts.eventType,
    company_id: recipient.company_id ?? null,
  };
  const { error: inAppError } = await admin.from("notifications").insert({ ...copy, type: "in_app" });
  if (inAppError) console.error("Could not save the in-app alert:", inAppError);

  const withinLimit = async (channel: "email" | "sms") =>
    opts.eventType !== "urgent_public_request" ||
    await claimDailySlot(admin, `urgent-request-${channel}`, opts.userId, URGENT_REQUESTS_PER_DAY);

  if (opts.urgentHtml && recipient.email_enabled && recipient.email) {
    try {
      if (!(await isSuppressed(admin, recipient.email)) && await withinLimit("email")) {
        const { sent } = await sendTemplateEmailWithLog("generic", recipient.email, {
          templateData: { subject: opts.title, preheader: opts.body, html: opts.urgentHtml },
          idempotencyKey: `${opts.eventType}-${opts.dedupeKey ?? crypto.randomUUID()}-${opts.userId}`,
        });
        if (sent) await admin.from("notifications").insert({ ...copy, type: "email" });
      }
    } catch (e) {
      console.error("Email send failed:", e);
    }
  }

  // SMS via Twilio gateway
  if (recipient.sms_enabled && recipient.phone && opts.smsBody && LOVABLE_API_KEY && TWILIO_API_KEY && TWILIO_FROM_NUMBER) {
    try {
      if (await withinLimit("sms")) {
        const res = await fetch("https://connector-gateway.lovable.dev/twilio/Messages.json", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${LOVABLE_API_KEY}`,
            "X-Connection-Api-Key": TWILIO_API_KEY,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({
            To: recipient.phone,
            From: TWILIO_FROM_NUMBER,
            Body: opts.smsBody,
          }),
        });
        if (!res.ok) console.error("Twilio SMS failed:", res.status, await res.text());
        else {
          await admin.from("notifications").insert({
            user_id: opts.userId,
            title: opts.title,
            body: opts.smsBody,
            type: "sms",
            reference_id: opts.referenceId,
            event_type: opts.eventType,
            company_id: recipient.company_id ?? null,
          });
        }
      }
    } catch (e) {
      console.error("Twilio SMS error:", e);
    }
  }

  if (opts.dedupeKey) await recordSent(opts.eventType, opts.dedupeKey, opts.userId);
}

async function handleWoAssigned(p: any) {
  const { work_order_id, title, assignee_id, actor_id } = p;
  if (!assignee_id || assignee_id === actor_id) return;
  await deliver({
    userId: assignee_id,
    title: `Work order assigned: ${title}`,
    body: `You have been assigned the work order "${title}".`,
    referenceId: work_order_id,
    eventType: "wo_assigned",
  });
}

async function handleWoStatusChanged(p: any) {
  const { work_order_id, title, new_status, creator_id, assignee_id, actor_id } = p;

  // Notify creator on completion
  if (new_status === "completed" && creator_id && creator_id !== actor_id) {
    await deliver({
      userId: creator_id,
      title: `Work order completed: ${title}`,
      body: `The work order "${title}" has been marked as completed.`,
      referenceId: work_order_id,
      eventType: "wo_status_changed",
    });
  }

  // Notify assignee for in-progress / other changes (when changed by someone else)
  if (
    assignee_id &&
    assignee_id !== actor_id &&
    new_status !== "completed" &&
    new_status !== "pending"
  ) {
    await deliver({
      userId: assignee_id,
      title: `Work order updated: ${title}`,
      body: `Status changed to "${new_status}" for "${title}".`,
      referenceId: work_order_id,
      eventType: "wo_status_changed",
    });
  }
}

/** The signed-in person behind a request, with the company they belong to. */
async function signedInMember(req: Request) {
  const token = req.headers.get("Authorization")?.replace(/^Bearer /, "");
  if (!token) return null;
  const { data: auth } = await admin.auth.getUser(token);
  if (!auth?.user) return null;
  const { data: profile } = await admin
    .from("profiles")
    .select("id, first_name, last_name, company_id")
    .eq("id", auth.user.id)
    .maybeSingle();
  return profile?.company_id ? profile : null;
}

/** People can share a report with their own teammates. The sender's name comes from their profile. */
async function handleReportShared(
  p: any,
  sender: { id: string; first_name: string | null; last_name: string | null; company_id: string },
): Promise<boolean> {
  const reportName = String(p?.report_name ?? "").trim().slice(0, 200);
  const recipients = Array.isArray(p?.recipients) ? p.recipients.map(String).slice(0, 100) : [];
  if (!reportName || recipients.length === 0) return false;

  const { data: teammates, error } = await admin
    .from("profiles")
    .select("id")
    .eq("company_id", sender.company_id)
    .neq("id", sender.id)
    .in("id", recipients);
  if (error) throw error;

  const senderName = [sender.first_name, sender.last_name].filter(Boolean).join(" ") || "A teammate";
  const summary = String(p.summary ?? "").trim().slice(0, 2000);
  for (const { id } of teammates ?? []) {
    await deliver({
      userId: id,
      title: `Report shared: ${reportName}`,
      body: `${senderName} shared the report "${reportName}" with you.${summary ? ` ${summary}` : ""}`,
      referenceId: p.report_id ? String(p.report_id).slice(0, 100) : reportName,
      eventType: "report_shared",
    });
  }
  return true;
}

function fmtTemp(tempC: number, unit: string): string {
  if ((unit || "F").toUpperCase() === "F") {
    const f = tempC * 9 / 5 + 32;
    return `${f.toFixed(1)}°F`;
  }
  return `${tempC.toFixed(1)}°C`;
}

async function handleWeatherAlert(p: any) {
  const { company_id, location_id, location_name, kind, temperature_c, unit, min_c, max_c } = p;
  if (!company_id || !location_id) return;

  const tempStr = fmtTemp(Number(temperature_c), unit || "F");
  let title = "";
  let body = "";
  if (kind === "high") {
    title = `High temperature at ${location_name}`;
    body = `Temperature at ${location_name} is ${tempStr}, above the configured max (${max_c != null ? fmtTemp(Number(max_c), unit) : "n/a"}).`;
  } else if (kind === "low") {
    title = `Low temperature at ${location_name}`;
    body = `Temperature at ${location_name} is ${tempStr}, below the configured min (${min_c != null ? fmtTemp(Number(min_c), unit) : "n/a"}).`;
  } else if (kind === "recovered") {
    title = `Temperature back to normal at ${location_name}`;
    body = `Temperature at ${location_name} is ${tempStr}, back within configured range.`;
  } else {
    return;
  }

  // Notify all admins + managers in the company
  const { data: roles } = await admin
    .from("user_roles")
    .select("user_id, role")
    .eq("company_id", company_id)
    .in("role", ["administrator", "manager"]);

  const targets = Array.from(new Set((roles ?? []).map((r: any) => r.user_id))).filter(Boolean);

  for (const userId of targets) {
    await deliver({
      userId,
      title,
      body,
      referenceId: location_id,
      eventType: "weather_alert",
      dedupeKey: `${location_id}:${kind}:${new Date().toISOString().slice(0, 13)}`,
      urgentHtml: `<p>${esc(body)}</p>`,
      smsBody: `${title}: ${tempStr}`,
    });
  }
}

async function handleNewPublicRequest(p: any, urgent: boolean) {
  const { request_id, company_id, title, description, location, contact_name, contact_email, contact_phone, photos } = p;
  if (!company_id || !request_id) return;

  const { data: roles } = await admin
    .from("user_roles")
    .select("user_id, role")
    .eq("company_id", company_id)
    .in("role", ["administrator", "manager"]);

  const targets = Array.from(new Set((roles ?? []).map((r: any) => r.user_id))).filter(Boolean);

  const subject = urgent ? `🚨 Urgent request: ${title}` : `New request: ${title}`;
  const photoArr: string[] = Array.isArray(photos) ? photos : [];
  const bodyHtml = `
    <p><strong>${urgent ? "An urgent maintenance request" : "A new maintenance request"} was just submitted via your public portal.</strong></p>
    <p><strong>Title:</strong> ${esc(title)}</p>
    ${description ? `<p><strong>Description:</strong><br/>${esc(description)}</p>` : ""}
    ${location ? `<p><strong>Location:</strong> ${esc(location)}</p>` : ""}
    <p><strong>Submitted by:</strong> ${esc(contact_name || "Anonymous")}${
      contact_email ? ` &lt;${esc(contact_email)}&gt;` : ""
    }${contact_phone ? ` · ${esc(contact_phone)}` : ""}</p>
    ${photoArr.length > 0 ? `<p><strong>Photos:</strong></p><p>${photoArr.map((u) => `<a href="${esc(u)}"><img src="${esc(u)}" alt="Request photo" style="max-width:140px;max-height:140px;margin:4px;border-radius:6px;border:1px solid #ddd"/></a>`).join("")}</p>` : ""}
    <p>Open the <a href="https://maintenease.com/requests">request inbox</a> to triage.</p>
  `.trim();
  const smsBody = urgent
    ? `URGENT request: ${title}${location ? ` @ ${location}` : ""}. Open the inbox to triage.`
    : `New request: ${title}${location ? ` @ ${location}` : ""}.`;

  const inAppBody = [
    `${urgent ? "An urgent maintenance request" : "A new maintenance request"} was just submitted via your public portal.`,
    `Title: ${title}`,
    description ? `Description: ${description}` : null,
    location ? `Location: ${location}` : null,
    `Submitted by: ${contact_name || "Anonymous"}${contact_email ? ` <${contact_email}>` : ""}${contact_phone ? ` · ${contact_phone}` : ""}`,
    `Open the request inbox to triage.`,
  ].filter(Boolean).join("\n\n");

  for (const userId of targets) {
    await deliver({
      userId,
      title: subject,
      body: inAppBody,
      urgentHtml: urgent ? bodyHtml : undefined,
      referenceId: request_id,
      eventType: urgent ? "urgent_public_request" : "new_public_request",
      dedupeKey: request_id,
      smsBody: urgent ? smsBody : undefined,
    });
  }
}

serve(async (req) => {
  const corsHeaders = corsHeadersForRequest(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

  try {
    const { event_type, payload } = (await req.json().catch(() => null)) ?? {};

    // Everything except sharing a report comes from the database: triggers and scheduled jobs.
    if (!(await isInternalCall(req, admin, "notify-event"))) {
      const sender = event_type === "report_shared" ? await signedInMember(req) : null;
      if (!sender) return json({ error: "Unauthorized" }, 401);
      if (!(await claimDailySlot(admin, "report-share", sender.id, REPORT_SHARES_PER_DAY))) {
        return json({ error: "You have reached today's limit for sharing reports. Please try again tomorrow." }, 429);
      }
      return (await handleReportShared(payload, sender))
        ? json({ ok: true })
        : json({ error: "Choose a report and at least one teammate." }, 400);
    }

    switch (event_type) {
      case "wo_assigned":
        await handleWoAssigned(payload);
        break;
      case "wo_status_changed":
        await handleWoStatusChanged(payload);
        break;
      case "daily_summary":
        return json({
          ok: true,
          ...(await sendDailySummaries(
            admin,
            (email, data, idempotencyKey) =>
              sendTemplateEmailWithLog("daily-summary", email, { templateData: data, idempotencyKey }),
            new Date(),
            payload?.only_user_id,
          )),
        });
      case "weather_alert":
        await handleWeatherAlert(payload);
        break;
      case "urgent_public_request":
        await handleNewPublicRequest(payload, true);
        break;
      case "new_public_request":
        await handleNewPublicRequest(payload, false);
        break;
      default:
        return json({ error: `Unknown event_type: ${event_type}` }, 400);
    }

    return json({ ok: true });
  } catch (err) {
    console.error("notify-event error:", err);
    return json({ error: "Could not process this alert" }, 500);
  }
});
