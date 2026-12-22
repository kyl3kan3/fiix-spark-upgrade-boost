import { assertEquals, assertRejects } from "jsr:@std/assert@1";
import { isInternalCall } from "./internalCall.ts";

const SERVICE_KEY = "service-key";
Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", SERVICE_KEY);

/** Knows one secret, like the database function. */
const database = {
  rpc: (_name: string, { _secret }: Record<string, unknown>) =>
    Promise.resolve({ data: _secret === "right", error: null }),
};
const request = (headers: Record<string, string>) => new Request("https://example.com", { headers });

Deno.test("lets in the database and our own functions", async () => {
  assertEquals(await isInternalCall(request({ "x-notify-secret": "right" }), database), true);
  assertEquals(await isInternalCall(request({ Authorization: `Bearer ${SERVICE_KEY}` }), database), true);
});

Deno.test("keeps everyone else out", async () => {
  assertEquals(await isInternalCall(request({}), database), false);
  assertEquals(await isInternalCall(request({ "x-notify-secret": "wrong" }), database), false);
  assertEquals(await isInternalCall(request({ Authorization: "Bearer someone-signed-in" }), database), false);
});

Deno.test("a secret that cannot be checked is an error, not a yes", async () => {
  const broken = { rpc: () => Promise.resolve({ data: null, error: new Error("offline") }) };
  await assertRejects(() => isInternalCall(request({ "x-notify-secret": "right" }), broken));
});
