import { type AuthContact, confirmedEmail } from "../_shared/contact.ts";
import { isSuppressed } from "../_shared/suppression.ts";
import {
  buildSummary,
  companyTimeZone,
  isSummaryTime,
  localDay,
  type Summary,
  type SummaryUpdate,
  type SummaryWorkOrder,
} from "./summary.ts";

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

    const today = localDay(now, timeZone);
    const everyone = await rows<{ id: string; first_name: string | null }>(
      admin.from("profiles").select("id, first_name").eq("company_id", company.id),
    );
    // Everything below is read per person, because the API returns at most 1,000 rows and one busy
    // person must not push a teammate's items out.
    for (const person of onlyUserId ? everyone.filter(({ id }) => id === onlyUserId) : everyone) {
      totals.people++;
      const [previous] = await rows<{ reference_id: string; sent_at: string }>(
        admin.from("notification_dispatch_log")
          .select("reference_id, sent_at")
          .eq("event_type", EVENT)
          .eq("recipient_id", person.id)
          .order("sent_at", { ascending: false })
          .limit(1),
      );
      if (previous?.reference_id === today) continue;
      const lastSummaryAt = previous ? new Date(previous.sent_at) : null;
      const since = Math.max(lastSummaryAt?.getTime() ?? now.getTime() - DAY, now.getTime() - 7 * DAY);

      const [workOrders, updates] = await Promise.all([
        rows<SummaryWorkOrder>(
          admin.from("work_orders")
            .select("id, title, due_date")
            .eq("company_id", company.id)
            .or(`assigned_to.eq.${person.id},created_by.eq.${person.id}`)
            .not("status", "in", "(completed,cancelled)")
            .lt("due_date", new Date(now.getTime() + 2 * DAY).toISOString())
            .order("due_date", { ascending: false }),
        ),
        rows<SummaryUpdate>(
          admin.from("notifications")
            .select("title, event_type, reference_id")
            .eq("user_id", person.id)
            .eq("type", "in_app")
            .or(`event_type.is.null,event_type.neq.${EVENT}`)
            .gt("created_at", new Date(since).toISOString())
            .lte("created_at", now.toISOString())
            .order("created_at", { ascending: true }),
        ),
      ]);
      const summary = buildSummary({ now, timeZone, lastSummaryAt, workOrders, updates });
      if (!summary) {
        totals.quiet++;
        continue;
      }

      const claim = { event_type: EVENT, reference_id: today, recipient_id: person.id };
      // sent_at marks what this summary covers. Anything that arrives after `now` goes into the next one.
      const { error: claimError } = await admin.from("notification_dispatch_log")
        .insert({ ...claim, sent_at: now.toISOString() });
      if (claimError?.code === "23505") continue; // another run is already writing to this person
      if (claimError) throw claimError;

      try {
        const [preference] = await rows<{ email_enabled: boolean }>(
          admin.from("notification_preferences").select("email_enabled").eq("user_id", person.id),
        );
        const { data: auth, error: authError } = await admin.auth.admin.getUserById(person.id);
        if (authError) throw authError;
        const email = preference?.email_enabled === false ? null : confirmedEmail(auth?.user as AuthContact);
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
