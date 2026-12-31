import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Subscription } from "@/services/subscriptionService";
import PredictiveMaintenancePage from "../PredictiveMaintenancePage";

const { subscriptionState, makeSubscription } = vi.hoisted(() => {
  const subscriptionState = { tier: "starter" as Subscription["tier"] };
  const makeSubscription = (tier: Subscription["tier"]): Subscription => ({
    tier,
    status: "active",
    billing_interval: "month",
    included_seats: 5,
    paid_seats: 0,
    total_seats: 5,
    trial_ends_at: null,
    current_period_end: null,
    cancel_at_period_end: false,
    is_active: true,
    asset_limit: null,
    work_order_limit: null,
  });
  return { subscriptionState, makeSubscription };
});

vi.mock("@/services/subscriptionService", () => ({
  getCompanySubscription: () => Promise.resolve(makeSubscription(subscriptionState.tier)),
}));

vi.mock("@/hooks/usePredictiveMaintenance", () => ({
  usePredictiveMaintenance: () => ({
    scores: [],
    stats: {
      total: 0,
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
      averageRisk: 0,
      failuresNext30Days: 0,
      lastComputedAt: null,
    },
    runs: [],
    isLoading: false,
    isLoadingRuns: false,
    error: null,
    refetch: vi.fn(),
    recompute: vi.fn(),
    isRecomputing: false,
    recomputeError: null,
  }),
}));

vi.mock("@/components/dashboard/DashboardLayout", () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/components/predictiveMaintenance/PredictiveMaintenanceDashboard", () => ({
  default: () => <div data-testid="predictive-dashboard">Dashboard</div>,
}));

vi.mock("@/components/predictiveMaintenance/RiskScoreRunsHistory", () => ({
  default: () => <div data-testid="risk-runs-history">Runs</div>,
}));

vi.mock("@/components/predictiveMaintenance/PredictiveDataEntryActions", () => ({
  default: () => null,
}));

function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <PredictiveMaintenancePage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  subscriptionState.tier = "starter";
});

describe("PredictiveMaintenancePage paywall", () => {
  it("gates predictive content behind PaywallGate feature predictive_maintenance", async () => {
    subscriptionState.tier = "starter";
    renderPage();

    expect(
      await screen.findByRole("heading", { name: "Predictive maintenance is a Pro feature" }),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("predictive-dashboard")).not.toBeInTheDocument();
    expect(screen.queryByTestId("risk-runs-history")).not.toBeInTheDocument();
  });

  it("renders the dashboard for Pro subscribers", async () => {
    subscriptionState.tier = "pro";
    renderPage();

    expect(await screen.findByTestId("predictive-dashboard")).toBeInTheDocument();
    expect(screen.getByTestId("risk-runs-history")).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Predictive maintenance is a Pro feature" }),
    ).not.toBeInTheDocument();
  });
});