import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeadersForRequest } from "../_shared/cors.ts";
import { confirmedEmail } from "../_shared/contact.ts";
import { claimDailySlot } from "../_shared/dailyLimit.ts";
import { inviteCompanyName, inviteDailyLimit } from "../_shared/inviteRules.ts";
import { sendTemplateEmailWithLog } from "../_shared/transactional-email-templates/send-with-log.ts";

interface EmailRequest {
  notificationType: string;
  referenceId?: string;
}

interface Email {
  to: string;
  subject: string;
  html: string;
  dailyLimit: number;
  idempotencyKey?: string;
}

const esc = (v: unknown) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;")
  .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

// Sends the two emails the app asks for: a test email to the caller's own confirmed address, and
// an invitation the caller created. Recipient and content are decided here, so any `to`, `subject`
// or `body` in the request is ignored.
const handler = async (req: Request): Promise<Response> => {
  const corsHeaders = corsHeadersForRequest(req);
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }
  const reply = (status: number, body: Record<string, unknown>) =>
    new Response(JSON.stringify(body), {
      status, headers: { "Content-Type": "application/json", ...corsHeaders },
    });

  try {
    const authHeader = req.headers.get("authorization") ?? "";
    const jwt = authHeader.replace("Bearer ", "");
    if (!jwt) return reply(401, { success: false, error: "Unauthorized" });

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !anonKey || !serviceKey) {
      return reply(500, { success: false, error: "Server misconfigured" });
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: `Bearer ${jwt}` } },
      auth: { persistSession: false },
    });
    const { data: userData, error: userError } = await userClient.auth.getUser(jwt);
    const user = userData?.user;
    if (userError || !user) return reply(401, { success: false, error: "Unauthorized" });

    const adminClient = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
    const { notificationType, referenceId } = (await req.json()) as EmailRequest;
    let email: Email;

    if (notificationType === "test") {
      const to = confirmedEmail(user);
      if (!to) return reply(403, { success: false, error: "Confirm your account email first" });
      email = {
        to,
        subject: "MaintenEase test email",
        html: `<div style="font-family:Arial,sans-serif;padding:24px;color:#111"><h2 style="margin:0 0 12px">Email is working ✅</h2><p>This is a test email from MaintenEase confirming end-to-end delivery.</p><p style="color:#666;font-size:12px;margin-top:24px">Sent to ${esc(to)}</p></div>`,
        dailyLimit: 10,
      };
    } else if (notificationType === "invitation" && referenceId) {
      const { data: invite } = await adminClient
        .from("organization_invitations")
        .select("email, invited_by, status, token, organization_id")
        .eq("id", referenceId)
        .maybeSingle();
      if (!invite || invite.status !== "pending" || invite.invited_by !== user.id) {
        return reply(403, { success: false, error: "Recipient not permitted for this sender" });
      }
      if (!confirmedEmail(user)) return reply(403, { success: false, error: "Confirm your account email first" });
      // The sender must still be an administrator of the company they are inviting people to.
      const [role, profile, company, subscription] = await Promise.all([
        adminClient.from("user_roles").select("role").eq("user_id", user.id)
          .eq("company_id", invite.organization_id).eq("role", "administrator").maybeSingle(),
        adminClient.from("profiles").select("company_id").eq("id", user.id).maybeSingle(),
        adminClient.from("companies").select("name").eq("id", invite.organization_id).maybeSingle(),
        adminClient.from("subscriptions").select("status").eq("company_id", invite.organization_id).maybeSingle(),
      ]);
      if (!role.data || profile.data?.company_id !== invite.organization_id) {
        return reply(403, { success: false, error: "Only administrators can send invitations" });
      }
      const companyName = inviteCompanyName(company.data?.name);
      const inviteUrl = `https://maintenease.com/auth?signup=true&token=${encodeURIComponent(String((invite as any).token ?? ""))}`;
      email = {
        to: String(invite.email).trim(),
        subject: `You're invited to join ${companyName} on MaintenEase`,
        html: `<div style="font-family:sans-serif;max-width:600px;margin:0 auto"><h2>You're invited to join ${esc(companyName)}!</h2><p>You've been invited to join <strong>${esc(companyName)}</strong> on MaintenEase, a maintenance management platform.</p><p style="margin:20px 0"><a href="${esc(inviteUrl)}" style="background-color:#2563eb;color:#ffffff;padding:12px 24px;text-decoration:none;border-radius:6px;display:inline-block">Accept Invitation</a></p><p>Or copy and paste this link into your browser:</p><p style="word-break:break-all;color:#666">${esc(inviteUrl)}</p><p>This invitation will expire in 7 days.</p><p>Best regards,<br>The MaintenEase Team</p></div>`,
        dailyLimit: inviteDailyLimit(subscription.data?.status),
        idempotencyKey: `invitation-${referenceId}`,
      };
    } else {
      return reply(400, { success: false, error: "Unknown email type" });
    }

    if (!(await claimDailySlot(adminClient, `email-${notificationType}`, user.id, email.dailyLimit))) {
      return reply(429, { success: false, error: "You've reached today's email limit. Try again tomorrow." });
    }

    // Send through Lovable's managed email delivery
    const result = await sendTemplateEmailWithLog("generic", email.to, {
      templateData: { subject: email.subject, html: email.html },
      idempotencyKey: email.idempotencyKey,
    });

    return reply(200, { success: true, to: email.to, data: result });
  } catch (error: any) {
    console.error("send-email error", error);
    return reply(500, { success: false, error: "Email sending failed." });
  }
};

serve(handler);
