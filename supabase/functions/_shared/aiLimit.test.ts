import { assertEquals, assertMatch } from "jsr:@std/assert@1";
import { AI_REQUESTS_PER_DAY, claimAiRequest } from "./aiLimit.ts";
import { ALL_USERS } from "./dailyLimit.ts";

const NOON = new Date("2026-12-22T12:00:00Z");

/** Answers the subscription lookup, and counts slots per company like notification_dispatch_log. */
function fakeAdmin(status: string | null, used: Record<string, number> = {}) {
  return {
    from: (table: string) => {
      if (table === "subscriptions") {
        const query = {
          select: () => query,
          eq: () => query,
          maybeSingle: () => Promise.resolve({ data: status && { status }, error: null }),
        };
        return query;
      }
      let who = "";
      const query = {
        select: () => query,
        eq: (column: string, value: string) => (column === "recipient_id" && (who = value), query),
        like: () => Promise.resolve({ count: used[who] ?? 0, error: null }),
        insert: ({ recipient_id }: { recipient_id: string }) => {
          used[recipient_id] = (used[recipient_id] ?? 0) + 1;
          return Promise.resolve({ error: null });
        },
      };
      return query;
    },
  };
}

async function refusal(status: string | null, used: Record<string, number>) {
  const result = await claimAiRequest(fakeAdmin(status, used), "acme", "ai", NOON);
  return result.allowed ? null : result.message;
}

Deno.test("trials and paying companies have their own daily limit", async () => {
  const { trial, paid } = AI_REQUESTS_PER_DAY;
  for (const status of ["trialing", "canceled", null]) {
    assertEquals(await refusal(status, { acme: trial - 1 }), null);
    assertMatch((await refusal(status, { acme: trial }))!, /used today's 50 AI requests.*12 hours.*300 a day/);
  }
  for (const status of ["active", "past_due"]) {
    assertEquals(await refusal(status, { acme: paid - 1 }), null);
    assertEquals(await refusal(status, { acme: paid }), "Your company has used today's 300 AI requests. Please try again in about 12 hours.");
  }
});

Deno.test("everyone together has a limit, and a company at its own limit does not use it up", async () => {
  assertMatch((await refusal("active", { [ALL_USERS]: AI_REQUESTS_PER_DAY.everyone }))!, /busier than usual/);
  const used = { acme: AI_REQUESTS_PER_DAY.trial, [ALL_USERS]: 7 };
  await refusal("trialing", used);
  assertEquals(used[ALL_USERS], 7);
});
