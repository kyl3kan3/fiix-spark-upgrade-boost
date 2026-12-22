import { assertEquals } from "jsr:@std/assert@1";
import { buildSummary, companyTimeZone, isSummaryTime } from "./summary.ts";

const CHICAGO = "America/Chicago";
const tuesday = new Date("2026-12-22T13:05:00Z"); // 7:05 in Chicago
const daysAgo = (days: number, from = tuesday) => new Date(from.getTime() - days * 24 * 60 * 60 * 1000);
const workOrder = (title: string, due: Date) => ({ id: title, title, due_date: due.toISOString() });
const build = (input: Partial<Parameters<typeof buildSummary>[0]>) =>
  buildSummary({ now: tuesday, timeZone: CHICAGO, workOrders: [], updates: [], lastSummaryAt: daysAgo(1), ...input });

Deno.test("goes out between 7 and 10 in the company's own morning", () => {
  assertEquals(isSummaryTime(new Date("2026-12-22T12:59:00Z"), CHICAGO), false);
  assertEquals(isSummaryTime(new Date("2026-12-22T13:05:00Z"), CHICAGO), true);
  assertEquals(isSummaryTime(new Date("2026-12-22T16:05:00Z"), CHICAGO), false);
  assertEquals(isSummaryTime(new Date("2026-07-22T12:05:00Z"), CHICAGO), true); // daylight saving time
  assertEquals(isSummaryTime(new Date("2026-12-22T00:05:00Z"), "Asia/Bangkok"), true);
  assertEquals(isSummaryTime(tuesday, "UTC"), true); // never chose a time zone: US Central morning
});

Deno.test("an unknown time zone falls back to the stored default", () => {
  assertEquals(companyTimeZone("Mars/Base"), "UTC");
  assertEquals(companyTimeZone(null), "UTC");
  assertEquals(companyTimeZone(CHICAGO), CHICAGO);
});

Deno.test("the first summary lists everything that is already overdue", () => {
  const summary = build({ workOrders: [workOrder("Fix pump", daysAgo(200))], lastSummaryAt: null });
  assertEquals(summary?.subject, "Your work orders: 1 overdue");
  assertEquals(summary?.overdue, [{ title: "Fix pump", detail: "Due Jun 5", path: "/work-orders/Fix pump" }]);
});

Deno.test("stays quiet when the only news is old", () => {
  const workOrders = [workOrder("Fix pump", daysAgo(30))];
  assertEquals(build({ workOrders }), null);
  assertEquals(build({}), null);
  assertEquals(build({ workOrders: [workOrder("Later", daysAgo(-1.5))] }), null);
});

Deno.test("writes when something is due today, just became overdue or was updated", () => {
  const old = workOrder("Old job", daysAgo(30));
  const dueToday = build({ workOrders: [old, workOrder("Today", new Date("2026-12-23T05:00:00Z"))] });
  assertEquals(dueToday?.subject, "Your work orders: 1 overdue, 1 due today");
  assertEquals(dueToday?.text, "Today, Old job.");

  assertEquals(build({ workOrders: [old, workOrder("Yesterday", daysAgo(1))] })?.overdue.length, 2);

  const updates = [
    { title: "New request: Leak", event_type: "new_public_request", reference_id: "r1" },
    { title: "Work order assigned: Paint", event_type: "wo_assigned", reference_id: "w1" },
  ];
  assertEquals(build({ updates })?.updates.map(({ path }) => path), ["/requests", "/work-orders/w1"]);
  assertEquals(build({ updates })?.subject, "Your work orders: 2 updates");
});

Deno.test("repeats what is still overdue on Mondays", () => {
  const monday = new Date("2026-12-21T13:05:00Z");
  const workOrders = [workOrder("Fix pump", daysAgo(30))];
  assertEquals(build({ now: monday, lastSummaryAt: daysAgo(3, monday), workOrders })?.overdue.length, 1);
});
