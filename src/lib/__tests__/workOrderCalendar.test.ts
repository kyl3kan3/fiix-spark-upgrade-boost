import { expect, it, vi } from "vitest";
import { calendarDayInTimezone, isWorkOrderOverdue } from "../workOrderDueDate";

it("reuses the company calendar across a batch and changes dates for the next zone", () => {
  let count = 0;
  const formatter = new Proxy(Intl.DateTimeFormat, {
    construct(target, args) {
      count += 1;
      return Reflect.construct(target, args);
    },
  });
  vi.stubGlobal("Intl", Object.create(Intl, { DateTimeFormat: { value: formatter } }));
  const due = "2026-12-27T02:00:00Z";
  const now = new Date("2026-12-27T20:00:00Z");
  try {
    for (let i = 0; i < 20; i += 1) {
      expect(isWorkOrderOverdue(due, "America/Chicago", now)).toBe(true);
    }
    expect(count).toBe(1);
    expect(calendarDayInTimezone(due, "Not/AZone")).toBe("2026-12-27");
    expect(calendarDayInTimezone(due, "America/Chicago")).toBe("2026-12-26");
    expect(isWorkOrderOverdue(due, "Asia/Tokyo", now)).toBe(true);
    expect(calendarDayInTimezone(due, "Asia/Tokyo")).toBe("2026-12-27");
    expect(calendarDayInTimezone(due, "America/Chicago")).toBe("2026-12-26");
  } finally {
    vi.unstubAllGlobals();
  }
});
