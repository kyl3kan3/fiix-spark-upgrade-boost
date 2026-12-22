import { assertEquals, assertRejects } from "jsr:@std/assert@1";
import { claimDailySlot } from "./dailyLimit.ts";

/** In-memory notification_dispatch_log with the real table's unique key. */
function fakeAdmin(failWith?: { code: string }) {
  const rows = new Set<string>();
  return {
    from: () => ({
      select() {
        const filters: string[] = [];
        const query = {
          eq: (_column: string, value: string) => (filters.push(value), query),
          like: async (_column: string, pattern: string) => {
            await new Promise((resolve) => setTimeout(resolve, 1));
            const [eventType, user] = filters;
            const prefix = `${eventType}|${user}|${pattern.slice(0, -1)}`;
            return { count: [...rows].filter((row) => row.startsWith(prefix)).length, error: null };
          },
        };
        return query;
      },
      insert: async (row: { event_type: string; reference_id: string; recipient_id: string }) => {
        await new Promise((resolve) => setTimeout(resolve, 1));
        if (failWith) return { error: failWith };
        const key = `${row.event_type}|${row.recipient_id}|${row.reference_id}`;
        if (rows.has(key)) return { error: { code: "23505" } };
        rows.add(key);
        return { error: null };
      },
    }),
  };
}

Deno.test("requests sent at the same moment cannot exceed the daily limit", async () => {
  const admin = fakeAdmin();
  const results = await Promise.all(
    Array.from({ length: 25 }, () => claimDailySlot(admin, "sms-test", "user-a", 3)),
  );
  assertEquals(results.filter(Boolean).length, 3);
  assertEquals(await claimDailySlot(admin, "sms-test", "user-a", 3), false);
});

Deno.test("limits are separate per user, per action and per day", async () => {
  const admin = fakeAdmin();
  const today = new Date("2026-12-22T23:59:00Z");
  assertEquals(await claimDailySlot(admin, "sms-test", "user-a", 1, today), true);
  assertEquals(await claimDailySlot(admin, "sms-test", "user-a", 1, today), false);
  assertEquals(await claimDailySlot(admin, "sms-test", "user-b", 1, today), true);
  assertEquals(await claimDailySlot(admin, "email-self", "user-a", 1, today), true);
  assertEquals(await claimDailySlot(admin, "sms-test", "user-a", 1, new Date("2026-12-23T00:01:00Z")), true);
});

Deno.test("a database error stops the send instead of skipping the limit", async () => {
  await assertRejects(() => claimDailySlot(fakeAdmin({ code: "42P01" }), "sms-test", "user-a", 3));
});
