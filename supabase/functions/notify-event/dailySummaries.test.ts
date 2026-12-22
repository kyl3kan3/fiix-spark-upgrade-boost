import { assertEquals } from "jsr:@std/assert@1";
import { sendDailySummaries } from "./dailySummaries.ts";

const MORNING = new Date("2026-12-22T13:05:00Z"); // 7:05 in Chicago

/** One company with one overdue job. Reads ignore filters; the log keeps its unique key. */
function fakeAdmin(person: { emailOff?: boolean; unsubscribed?: boolean; unconfirmed?: boolean } = {}) {
  const log: { recipient_id: string; reference_id: string; sent_at: string }[] = [];
  const saved: { type: string }[] = [];
  const tables: Record<string, unknown[]> = {
    companies: [{ id: "acme", timezone: "America/Chicago" }],
    profiles: [{ id: "ann", first_name: "Ann" }],
    work_orders: [{ id: "w1", title: "Fix pump", due_date: "2026-12-20T18:00:00Z", assigned_to: "ann", created_by: null }],
    notifications: [],
    notification_preferences: person.emailOff ? [{ user_id: "ann", email_enabled: false }] : [],
    notification_dispatch_log: log,
    suppressed_emails: person.unsubscribed ? [{ id: "s1" }] : [],
  };
  const admin = {
    auth: {
      admin: {
        getUserById: () =>
          Promise.resolve({
            data: { user: { email: "ann@example.com", email_confirmed_at: person.unconfirmed ? null : "2026-01-01" } },
            error: null,
          }),
      },
    },
    from(table: string) {
      const query: unknown = new Proxy({}, {
        get: (_target, method) =>
          method === "then"
            ? (resolve: (value: unknown) => void) => resolve({ data: [...tables[table]], error: null })
            : () => query,
      });
      return {
        select: () => query,
        insert(rows: any) {
          if (table === "notifications") saved.push(...rows);
          else if (log.length) return Promise.resolve({ error: { code: "23505" } });
          else log.push(rows);
          return Promise.resolve({ error: null });
        },
        delete: () => ({ match: () => Promise.resolve(log.splice(0)) }),
      };
    },
  };
  return { admin, log, saved: () => saved.map(({ type }) => type) };
}

Deno.test("sends one email a day, and saves it in the app", async () => {
  const { admin, log, saved } = fakeAdmin();
  const sent: string[] = [];
  const send = (email: string, data: { subject: string }) => {
    sent.push(`${email}: ${data.subject}`);
    return Promise.resolve({ sent: true });
  };

  await Promise.all([sendDailySummaries(admin, send, MORNING), sendDailySummaries(admin, send, MORNING)]);
  await sendDailySummaries(admin, send, MORNING);

  assertEquals(sent, ["ann@example.com: Your work orders: 1 overdue"]);
  assertEquals(saved(), ["in_app", "email"]);
  // The next summary starts where this one stopped reading, not when it was sent.
  assertEquals(log[0].sent_at, MORNING.toISOString());
});

Deno.test("tries again on the next run when sending fails", async () => {
  const { admin, saved } = fakeAdmin();
  const failed = await sendDailySummaries(admin, () => Promise.reject(new Error("offline")), MORNING);
  assertEquals([failed.failed, saved()], [1, []]);

  const retried = await sendDailySummaries(admin, () => Promise.resolve({ sent: true }), MORNING);
  assertEquals([retried.emailed, saved()], [1, ["in_app", "email"]]);
});

Deno.test("never emails people who said no or did not confirm their address", async () => {
  for (const person of [{ emailOff: true }, { unsubscribed: true }, { unconfirmed: true }]) {
    const { admin, saved } = fakeAdmin(person);
    await sendDailySummaries(admin, () => Promise.reject(new Error("must not send")), MORNING);
    assertEquals(saved(), ["in_app"]);
  }
});

Deno.test("waits for the company's morning", async () => {
  const { admin, saved } = fakeAdmin();
  const totals = await sendDailySummaries(admin, () => Promise.resolve({ sent: true }), new Date("2026-12-22T20:05:00Z"));
  assertEquals([totals.people, saved()], [0, []]);
});
