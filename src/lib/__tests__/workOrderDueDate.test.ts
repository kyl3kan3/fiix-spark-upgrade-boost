import { describe, expect, it } from "vitest";
import {
  calendarDayInTimezone,
  formatWorkOrderDueLabel,
  isWorkOrderDueToday,
  isWorkOrderOverdue,
  workOrderDueInstantFromDateInput,
} from "../workOrderDueDate";

describe("workOrderDueDate", () => {
  const chicago = "America/Chicago";

  it("treats UTC-midnight Oct 27 as Oct 26 in Central for overdue (legacy bug)", () => {
    const utcMidnightOct27 = "2026-10-27T00:00:00.000Z";
    expect(calendarDayInTimezone(utcMidnightOct27, chicago)).toBe("2026-10-26");
    expect(isWorkOrderOverdue(utcMidnightOct27, chicago, new Date("2026-10-27T15:00:00.000Z"))).toBe(
      true,
    );
  });

  it("treats noon Central Oct 27 as due Oct 27 in Central", () => {
    const noonCentralOct27 = "2026-10-27T17:00:00.000Z";
    expect(calendarDayInTimezone(noonCentralOct27, chicago)).toBe("2026-10-27");
    expect(
      isWorkOrderOverdue(noonCentralOct27, chicago, new Date("2026-10-27T15:00:00.000Z")),
    ).toBe(false);
    expect(isWorkOrderDueToday(noonCentralOct27, chicago, new Date("2026-10-27T20:00:00.000Z"))).toBe(
      true,
    );
  });

  it("formats due label in company timezone", () => {
    expect(formatWorkOrderDueLabel("2026-10-27T17:00:00.000Z", chicago)).toMatch(/Oct 27/);
  });

  it("stores manual date input as noon in company timezone", () => {
    const iso = workOrderDueInstantFromDateInput("2026-10-28", chicago);
    expect(calendarDayInTimezone(iso, chicago)).toBe("2026-10-28");
  });

  it.each([
    ["2026-03-08", "America/Chicago", "2026-03-08T17:00:00.000Z"],
    ["2026-11-01", "America/Chicago", "2026-11-01T18:00:00.000Z"],
    ["2026-03-08", "Australia/Adelaide", "2026-03-08T01:30:00.000Z"],
    ["2026-04-05", "Australia/Adelaide", "2026-04-05T02:30:00.000Z"],
    ["2026-01-12", "Pacific/Kiritimati", "2026-01-11T22:00:00.000Z"],
    ["2026-03-08", "Pacific/Chatham", "2026-03-07T22:15:00.000Z"],
    ["2026-04-05", "Pacific/Chatham", "2026-04-04T23:15:00.000Z"],
    ["2026-03-08", "Asia/Kathmandu", "2026-03-08T06:15:00.000Z"],
    ["2026-03-08", "America/St_Johns", "2026-03-08T14:30:00.000Z"],
  ])("stores %s at noon in %s", (day, zone, instant) => {
    expect(workOrderDueInstantFromDateInput(day, zone)).toBe(instant);
    expect(calendarDayInTimezone(instant, zone)).toBe(day);
  });

  it("preserves existing fallback and validation behavior", () => {
    expect(() => workOrderDueInstantFromDateInput("2026-03-08", "Invalid/Company")).toThrow(RangeError);
    expect(() => workOrderDueInstantFromDateInput("2026-13-08", chicago)).toThrow(RangeError);
    expect(workOrderDueInstantFromDateInput("2026-02-31", "Invalid/Company")).toBe("2026-03-03T12:00:00.000Z");
    expect(workOrderDueInstantFromDateInput(" 2026-03-08T00:00:00+05:45 ", "Invalid/Company")).toBe(
      "2026-03-07T18:15:00.000Z",
    );
    // Samoa skipped this local calendar day when it changed sides of the date line.
    expect(workOrderDueInstantFromDateInput("2011-12-30", "Pacific/Apia")).toBe(
      "2011-12-30T12:00:00.000Z",
    );
  });
});
