import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { describe, expect, it, vi } from "vitest";
import type { ActivityRow } from "@/services/dashboardActivityService";

const mocks = vi.hoisted(() => ({
  fetchActivityWindow: vi.fn(),
  fetchOpenWorkOrderPriorities: vi.fn(),
}));

vi.mock("@/services/dashboardActivityService", () => ({
  fetchActivityWindow: mocks.fetchActivityWindow,
  fetchOpenWorkOrderPriorities: mocks.fetchOpenWorkOrderPriorities,
}));

import { useMaintenanceActivity } from "./useMaintenanceActivity";

describe("useMaintenanceActivity", () => {
  it("counts a completion by completed_at even when its last edit was elsewhere", async () => {
    const now = new Date();
    const currentWeek = new Date(now);
    currentWeek.setHours(12, 0, 0, 0);
    const activityRows: ActivityRow[] = [
      {
        id: "completed-job",
        created_at: "2020-01-01T00:00:00.000Z",
        completed_at: currentWeek.toISOString(),
        status: "completed",
      },
    ];
    mocks.fetchActivityWindow.mockResolvedValue(activityRows);
    mocks.fetchOpenWorkOrderPriorities.mockResolvedValue([]);

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: PropsWithChildren) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(useMaintenanceActivity, { wrapper });

    await waitFor(() => expect(result.current.weeks).toHaveLength(6));
    expect(result.current.weeks[5].completed).toBe(1);
    expect(result.current.weeks[5].opened).toBe(0);
  });
});
