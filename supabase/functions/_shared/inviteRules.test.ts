import { assertEquals } from "jsr:@std/assert@1";
import { inviteCompanyName, inviteDailyLimit } from "./inviteRules.ts";

Deno.test("an invitation's company name cannot carry a link", () => {
  assertEquals(inviteCompanyName("Claim your prize at https://evil.example/win"), "Claim your prize at evil example win");
  assertEquals(inviteCompanyName("Visit evil.com"), "Visit evil com");
  assertEquals(inviteCompanyName("St. Mary's Co."), "St. Mary's Co.");
  assertEquals(inviteCompanyName("  "), "your team");
});

Deno.test("trial companies get a smaller daily invitation limit", () => {
  assertEquals(inviteDailyLimit("active"), 50);
  assertEquals(inviteDailyLimit("trialing"), 10);
  assertEquals(inviteDailyLimit(null), 10);
});
