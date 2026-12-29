import { beforeEach, describe, expect, it, vi } from "vitest";
import { validateWorkOrderRows } from "@/lib/csvImport";
import { importWorkOrders } from "../csvImportService";

const mocks = vi.hoisted(() => ({ insert: vi.fn() }));

vi.mock("@/services/supabaseHelpers", () => ({
  requireUserCompany: vi.fn().mockResolvedValue({ companyId: "company-1", userId: "user-1" }),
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

function validRows(dueDate: string) {
  const { rows, errors } = validateWorkOrderRows([{
    title: "Inspect pump",
    description: "Inspect the pump seals",
    priority: "high",
    status: "pending",
    due_date: dueDate,
  }]);
  expect(errors).toEqual([]);
  expect(rows).toHaveLength(1);
  return rows;
}

describe("importWorkOrders due dates", () => {
  beforeEach(() => {
    mocks.insert.mockReset();
    mocks.insert.mockResolvedValue({ error: null });
  });

  it("stores a spreadsheet date-only due date on that company calendar day", async () => {
    await importWorkOrders(validRows("2026-10-27"));

    expect(mocks.insert).toHaveBeenCalledWith([
      expect.objectContaining({
        company_id: "company-1",
        created_by: "user-1",
        due_date: "2026-10-27T17:00:00.000Z",
      }),
    ]);
  });

  it("preserves a spreadsheet due timestamp that already has a time", async () => {
    await importWorkOrders(validRows("2026-10-27T14:30:00-05:00"));

    expect(mocks.insert).toHaveBeenCalledWith([
      expect.objectContaining({ due_date: "2026-10-27T19:30:00.000Z" }),
    ]);
  });
});
