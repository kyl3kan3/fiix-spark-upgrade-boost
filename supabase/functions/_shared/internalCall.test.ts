import { assertEquals, assertRejects } from "jsr:@std/assert@1";
import { isInternalCall } from "./internalCall.ts";

const SERVICE_KEY = "service-key";
Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", SERVICE_KEY);
const TICKET = "6f9619ff-8b86-4d01-b42d-00cf4fc964ff";

/** Holds one ticket for notify-event that works once, like the database function. */
function database() {
  const tickets = new Set([`${TICKET} notify-event`]);
  return {
    rpc: (_name: string, { _ticket, _function_name }: Record<string, unknown>) =>
      Promise.resolve({ data: tickets.delete(`${_ticket} ${_function_name}`), error: null }),
  };
}
const request = (headers: Record<string, string>) => new Request("https://example.com", { headers });
const withTicket = request({ "x-internal-ticket": TICKET });

Deno.test("a ticket from the database works once", async () => {
  const db = database();
  assertEquals(await isInternalCall(withTicket, db, "notify-event"), true);
  assertEquals(await isInternalCall(withTicket, db, "notify-event"), false);
});

Deno.test("a ticket only works for the function it was made for", async () => {
  assertEquals(await isInternalCall(withTicket, database(), "weather-poll"), false);
});

Deno.test("our own functions get in with the service key, everyone else is kept out", async () => {
  const check = (headers: Record<string, string>) => isInternalCall(request(headers), database(), "notify-event");
  assertEquals(await check({ Authorization: `Bearer ${SERVICE_KEY}` }), true);
  assertEquals(await check({}), false);
  assertEquals(await check({ "x-internal-ticket": "not-a-ticket" }), false);
  assertEquals(await check({ Authorization: "Bearer someone-signed-in" }), false);
});

Deno.test("a ticket that cannot be checked is an error, not a yes", async () => {
  const broken = { rpc: () => Promise.resolve({ data: null, error: new Error("offline") }) };
  await assertRejects(() => isInternalCall(withTicket, broken, "notify-event"));
});
