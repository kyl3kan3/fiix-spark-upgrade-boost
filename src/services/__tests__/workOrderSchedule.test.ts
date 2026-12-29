import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPmSchedule } from "../workOrderService";

const mocks = vi.hoisted(() => ({ insert: vi.fn(), select: vi.fn() }));

vi.mock("@/services/supabaseHelpers", () => ({
  requireUserCompany: vi.fn().mockResolvedValue({ companyId: "company-1", userId: "user-1" }),
  requireUser: vi.fn(),
}));

vi.mock("@/services/companyTimezoneService", () => ({
  getCompanyTimezone: vi.fn().mockResolvedValue("America/Chicago"),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (table: string) => {
      if (table !== "work_orders") throw new Error(`Unexpected table: ${table}`);
      return { insert: mocks.insert };
    },
  },
}));

describe("createPmSchedule due dates", () => {
  beforeEach(() => {
    mocks.insert.mockReset();
    mocks.select.mockReset();
    mocks.insert.mockReturnValue({ select: mocks.select });
    mocks.select.mockResolvedValue({ data: [{ id: "wo-1" }], error: null });
  });

  it("stores the selected calendar day in the company timezone", async () => {
    await createPmSchedule({
      title: "Inspect pump",
      assetId: "asset-1",
      startDate: new Date(2026, 5, 15),
      priority: "high",
    });

    expect(mocks.insert).toHaveBeenCalledWith([
      expect.objectContaining({
        created_by: "user-1",
        due_date: "2026-06-15T17:00:00.000Z",
      }),
    ]);
  });

  it("keeps weekly occurrences on the same company weekdays across daylight saving", async () => {
    await createPmSchedule({
      title: "Inspect pump",
      assetId: "asset-1",
      startDate: new Date(2026, 9, 26),
      priority: "high",
      frequency: { value: 1, unit: "weeks" },
    });

    const rows = mocks.insert.mock.calls[0][0] as Array<{ due_date: string }>;
    expect(rows.slice(0, 2).map((row) => row.due_date)).toEqual([
      "2026-10-26T17:00:00.000Z",
      "2026-11-02T18:00:00.000Z",
    ]);
  });
});
