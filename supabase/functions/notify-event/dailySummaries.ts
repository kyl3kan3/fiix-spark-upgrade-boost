import { type AuthContact, confirmedEmail } from "../_shared/contact.ts";
import { isSuppressed } from "../_shared/suppression.ts";
import { buildSummary, companyTimeZone, isSummaryTime, localDay, type Summary, type SummaryUpdate } from "./summary.ts";

// Typed loosely because the functions use different supabase-js versions.
// deno-lint-ignore no-explicit-any
type AdminClient = any;

export type SendSummary = (
  email: string,
  data: Summary & { firstName?: string },
  idempotencyKey: string,
) => Promise<{ sent: boolean }>;

const DAY = 24 * 60 * 60 * 1000;
const EVENT = "daily_summary";

/** Runs a query and returns its rows, or throws. A failed read must never look like "nothing to report". */
async function rows<T>(query: PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

/**
 * Writes the daily summary to everyone whose company is in its morning. Each person gets at most
 * one a day: the row in notification_dispatch_log is claimed before sending and released again if
 * sending fails, so the next hourly run can retry.
 */
export async function sendDailySummaries(
  admin: AdminClient,
  send: SendSummary,
  now = new Date(),
  onlyUserId?: string,
) {
  const totals = { people: 0, emailed: 0, inAppOnly: 0, quiet: 0, failed: 0 };
  const companies = await rows<{ id: string; timezone: string | null }>(admin.from("companies").select("id, timezone"));

  for (const company of companies) {
    const timeZone = companyTimeZone(company.timezone);
    if (!onlyUserId && !isSummaryTime(now, timeZone)) continue;

    const everyone = await rows<{ id: string; first_name: string | null }>(
      admin.from("profiles").select("id, first_name").eq("company_id", company.id),
    );
    const people = onlyUserId ? everyone.filter(({ id }) => id === onlyUserId) : everyone;
    if (people.length === 0) continue;
    const ids = people.map(({ id }) => id);
    const today = localDay(now, timeZone);

    const [workOrders, notifications, log, preferences] = await Promise.all([
      rows<{ id: string; title: string; due_date: string; assigned_to: string | null; created_by: string | null }>(
        admin.from("work_orders")
          .select("id, title, due_date, assigned_to, created_by")
          .eq("company_id", company.id)
          .not("status", "in", "(completed,cancelled)")
          .lt("due_date", new Date(now.getTime() + 2 * DAY).toISOString())
          .order("due_date", { ascending: false }),
      ),
      rows<SummaryUpdate & { user_id: string; created_at: string }>(
        admin.from("notifications")
          .select("user_id, title, event_type, reference_id, created_at")
          .in("user_id", ids)
          .eq("type", "in_app")
          .or(`event_type.is.null,event_type.neq.${EVENT}`)
          .gt("created_at", new Date(now.getTime() - 7 * DAY).toISOString())
          .order("created_at", { ascending: false }),
      ),
      rows<{ recipient_id: string; reference_id: string; sent_at: string }>(
        admin.from("notification_dispatch_log")
          .select("recipient_id, reference_id, sent_at")
          .eq("event_type", EVENT)
          .in("recipient_id", ids)
          .gt("sent_at", new Date(now.getTime() - 14 * DAY).toISOString())
          .order("sent_at", { ascending: false }),
      ),
      rows<{ user_id: string; email_enabled: boolean }>(
        admin.from("notification_preferences").select("user_id, email_enabled").in("user_id", ids),
      ),
    ]);
    // Newest first, because the API returns at most 1,000 rows.
    const last = new Map(log.reverse().map((entry) => [entry.recipient_id, entry]));
    const emailOff = new Set(preferences.filter((row) => !row.email_enabled).map((row) => row.user_id));

    for (const person of people) {
      totals.people++;
      const previous = last.get(person.id);
      if (previous?.reference_id === today) continue;
      const lastSummaryAt = previous ? new Date(previous.sent_at) : null;
      const since = lastSummaryAt ?? new Date(now.getTime() - DAY);
      const summary = buildSummary({
        now,
        timeZone,
        lastSummaryAt,
        workOrders: workOrders.filter((wo) => wo.assigned_to === person.id || wo.created_by === person.id),
        updates: notifications.filter((n) => n.user_id === person.id && new Date(n.created_at) > since).reverse(),
      });
      if (!summary) {
        totals.quiet++;
        continue;
      }

      const claim = { event_type: EVENT, reference_id: today, recipient_id: person.id };
      const { error: claimError } = await admin.from("notification_dispatch_log").insert(claim);
      if (claimError?.code === "23505") continue; // another run is already writing to this person
      if (claimError) throw claimError;

      try {
        const { data: auth, error: authError } = await admin.auth.admin.getUserById(person.id);
        if (authError) throw authError;
        const email = emailOff.has(person.id) ? null : confirmedEmail(auth?.user as AuthContact);
        const emailed = !!email && !(await isSuppressed(admin, email)) &&
          (await send(email, { ...summary, firstName: person.first_name ?? undefined }, `daily-summary-${person.id}-${today}`)).sent;

        const copy = {
          user_id: person.id,
          company_id: company.id,
          title: summary.subject,
          body: summary.text,
          event_type: EVENT,
        };
        const { error } = await admin.from("notifications")
          .insert(emailed ? [{ ...copy, type: "in_app" }, { ...copy, type: "email" }] : [{ ...copy, type: "in_app" }]);
        if (error) console.error("Could not save the in-app summary for", person.id, error);
        totals[emailed ? "emailed" : "inAppOnly"]++;
      } catch (error) {
        console.error("Daily summary failed for", person.id, error);
        totals.failed++;
        await admin.from("notification_dispatch_log").delete().match(claim);
      }
    }
  }
  return totals;
}
