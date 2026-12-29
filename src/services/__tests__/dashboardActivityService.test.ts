import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const limit = vi.fn();
  const or = vi.fn(() => ({ limit }));
  const select = vi.fn(() => ({ or }));
  const from = vi.fn(() => ({ select }));
  return { from, select, or, limit };
});

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: mocks.from },
}));

import { fetchActivityWindow } from "../dashboardActivityService";

describe("fetchActivityWindow", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.limit.mockResolvedValue({ data: [], error: null });
  });

  it("filters completed work by completed_at instead of updated_at", async () => {
    await fetchActivityWindow("2026-12-01T00:00:00.000Z");

    expect(mocks.from).toHaveBeenCalledWith("work_orders");
    expect(mocks.select).toHaveBeenCalledWith("id, created_at, completed_at, status");
    expect(mocks.or).toHaveBeenCalledWith(
      "created_at.gte.2026-12-01T00:00:00.000Z,and(status.eq.completed,completed_at.gte.2026-12-01T00:00:00.000Z)",
    );
  });
});
