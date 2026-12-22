import { ALL_USERS, claimDailySlot } from "./dailyLimit.ts";

// The functions use different supabase-js versions, so only the part used here is typed.
// deno-lint-ignore no-explicit-any
type AdminClient = { from(table: string): any };

/** AI requests allowed per UTC day: for one company on a trial, for one paying company, and for everyone together. */
export const AI_REQUESTS_PER_DAY = { trial: 50, paid: 300, everyone: 2000 };

const HOUR = 60 * 60 * 1000;

/**
 * Claims one of today's AI requests for a company. Returns the message to show once they are used up.
 * Triage of public requests is counted apart, because anyone can send those.
 */
export async function claimAiRequest(
  admin: AdminClient,
  companyId: string,
  kind: "ai" | "ai-triage" = "ai",
  now = new Date(),
): Promise<{ allowed: true } | { allowed: false; message: string }> {
  const { data: subscription, error } = await admin
    .from("subscriptions")
    .select("status")
    .eq("company_id", companyId)
    .maybeSingle();
  if (error) throw error;
  const paid = ["active", "past_due"].includes(subscription?.status);
  const limit = paid ? AI_REQUESTS_PER_DAY.paid : AI_REQUESTS_PER_DAY.trial;

  const tomorrow = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  const hours = Math.max(1, Math.round((tomorrow - now.getTime()) / HOUR));
  const again = `Please try again in about ${hours} ${hours === 1 ? "hour" : "hours"}.`;

  // The company's own limit comes first, so one busy company cannot use up the shared one.
  if (!(await claimDailySlot(admin, kind, companyId, limit, now))) {
    return {
      allowed: false,
      message: `Your company has used today's ${limit} AI requests. ${again}${
        paid ? "" : ` Paid plans include ${AI_REQUESTS_PER_DAY.paid} a day.`
      }`,
    };
  }
  if (!(await claimDailySlot(admin, kind, ALL_USERS, AI_REQUESTS_PER_DAY.everyone, now))) {
    return { allowed: false, message: `AI is busier than usual today. ${again}` };
  }
  return { allowed: true };
}

/** The company of a signed-in user, which is what AI limits are counted against. */
export async function companyOf(admin: AdminClient, userId: string): Promise<string | null> {
  const { data, error } = await admin.from("profiles").select("company_id").eq("id", userId).maybeSingle();
  if (error) throw error;
  return data?.company_id ?? null;
}
