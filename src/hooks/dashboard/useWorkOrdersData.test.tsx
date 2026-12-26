import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, renderHook, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import type { PropsWithChildren } from "react";
import { RecentWorkOrders } from "@/components/dashboard/snapshot/RecentWorkOrders";
import { useWorkOrdersData } from "./useWorkOrdersData";

const fetchWorkOrders = vi.hoisted(() => vi.fn<typeof fetch>());

vi.mock("@/integrations/supabase/client", async () => {
  const { createClient } = await import("@supabase/supabase-js");
  return {
    supabase: createClient("https://example.supabase.co", "build-only-placeholder", {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { fetch: fetchWorkOrders },
    }),
  };
});

it("requests only dashboard fields and keeps stats and labels for nullable rows", async () => {
  const rows = [
    { id: "4", title: "Fan inspection", status: "pending", priority: "high", created_at: "2026-12-01T04:00:00Z", asset: { name: "Fan 4" } },
    { id: "3", title: "Replace filter", status: "in_progress", priority: "medium", created_at: "2026-12-01T03:00:00Z", asset: null },
    { id: "2", title: "Pump inspected", status: "completed", priority: "low", created_at: "2026-12-01T02:00:00Z", asset: { name: "Pump 2" } },
    { id: "1", title: "Inspect shelf", status: null, priority: null, created_at: "2026-12-01T01:00:00Z", asset: null },
  ];
  fetchWorkOrders.mockResolvedValueOnce(Response.json(rows));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(useWorkOrdersData, { wrapper });

  await waitFor(() => expect(result.current.workOrders).toEqual(rows));
  expect(result.current.stats).toEqual({ total: 4, open: 1, inProgress: 1, completed: 1 });
  expect(fetchWorkOrders).toHaveBeenCalledTimes(1);
  const [input] = fetchWorkOrders.mock.calls[0];
  const url = new URL(input instanceof Request ? input.url : input.toString());
  expect(url.pathname).toBe("/rest/v1/work_orders");
  expect(url.searchParams.get("select")).toBe(
    "id,title,status,priority,created_at,asset:assets(name)",
  );
  expect(url.searchParams.get("order")).toBe("created_at.desc");
  expect(url.searchParams.get("limit")).toBe("10");

  render(
    <MemoryRouter>
      <RecentWorkOrders workOrders={result.current.workOrders} />
    </MemoryRouter>,
  );
  expect(screen.getByText("Fan inspection").closest("a")).toHaveAttribute("href", "/work-orders/4");
  expect(screen.getByText(/Fan 4/)).toBeInTheDocument();
  expect(screen.getByText("Inspect shelf").closest("a")).toHaveAttribute("href", "/work-orders/1");
  expect(screen.getByText("unknown")).toBeInTheDocument();
});
