import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { format } from "date-fns";
import { describe, expect, it, vi } from "vitest";
import type { WorkOrderWithRelations } from "@/types/workOrders";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn().mockResolvedValue({ data: [], error: null }),
      })),
    })),
  },
}));

import { WorkOrderCompletionSection } from "./WorkOrderCompletionSection";

describe("WorkOrderCompletionSection", () => {
  it("shows the recorded completion time and completer, not the last edit time", () => {
    const completedAt = "2026-12-20T15:30:00.000Z";
    const updatedAt = "2026-12-29T09:00:00.000Z";
    const workOrder = {
      id: "job-1",
      status: "completed",
      completed_at: completedAt,
      updated_at: updatedAt,
      failure_code_id: null,
      downtime_code_id: null,
      downtime_minutes: null,
      completer: { first_name: "Jamie", last_name: "Chen" },
    } as WorkOrderWithRelations;
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    render(
      <QueryClientProvider client={client}>
        <WorkOrderCompletionSection workOrder={workOrder} />
      </QueryClientProvider>,
    );

    expect(screen.getByText(format(new Date(completedAt), "MMM d, yyyy h:mm a"))).toBeInTheDocument();
    expect(screen.getByText("Jamie Chen")).toBeInTheDocument();
    expect(screen.queryByText(format(new Date(updatedAt), "MMM d, yyyy h:mm a"))).not.toBeInTheDocument();
  });
});
