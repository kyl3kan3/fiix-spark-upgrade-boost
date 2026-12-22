import { assertEquals } from "jsr:@std/assert@1";
import { confirmedEmail, confirmedPhone, northAmericanPhone } from "./contact.ts";

Deno.test("only confirmed auth contacts count", () => {
  const confirmed = "2026-01-01T00:00:00Z";
  assertEquals(confirmedEmail({ email: " Owner@Example.com ", email_confirmed_at: confirmed }), "owner@example.com");
  assertEquals(confirmedEmail({ email: "owner@example.com", email_confirmed_at: null }), null);
  assertEquals(confirmedEmail(null), null);
  assertEquals(confirmedPhone({ phone: "16185550100", phone_confirmed_at: confirmed }), "+16185550100");
  assertEquals(confirmedPhone({ phone: "16185550100" }), null);
  assertEquals(confirmedPhone({ phone: "", phone_confirmed_at: confirmed }), null);
});

Deno.test("test texts only go to US and Canadian numbers", () => {
  for (const input of ["(618) 555-0100", "618.555.0100", "1 618 555 0100", "+1 (618) 555-0100"]) {
    assertEquals(northAmericanPhone(input), "+16185550100", input);
  }
  for (const input of ["", null, undefined, "+44 20 7946 0958", "+6185550100", "911", "5550100", "118 555 0100"]) {
    assertEquals(northAmericanPhone(input), null, String(input));
  }
});
