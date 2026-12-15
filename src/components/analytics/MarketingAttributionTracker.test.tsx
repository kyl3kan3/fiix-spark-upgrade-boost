import { StrictMode } from "react";
import { act, cleanup, render } from "@testing-library/react";
import { MemoryRouter, useNavigate } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MarketingAttributionTracker } from "./MarketingAttributionTracker";
import {
  getPendingMarketingEventInsertsForTests,
  resetDeferredMarketingEventQueueForTests,
  setMarketingPageEventInserterForTests,
  setPageViewDedupeStrategy,
} from "@/lib/analytics/marketingEvents";

let flushIdle: (() => void) | undefined;
vi.mock("@/lib/deferAuthBootstrap", () => ({
  hasWindowLoadCompleted: () => true,
  scheduleIdleTask: (task: () => void) => {
    flushIdle = task;
    return () => { flushIdle = undefined; };
  },
}));

describe("marketing route page views", () => {
  beforeEach(() => {
    resetDeferredMarketingEventQueueForTests();
    setPageViewDedupeStrategy("none");
    flushIdle = undefined;
    window.history.replaceState({}, "", "/learn/cmms?utm_source=quiet-visit");
  });

  afterEach(() => {
    cleanup();
    resetDeferredMarketingEventQueueForTests();
    setPageViewDedupeStrategy("session");
  });

  it("captures and delivers a quiet visit without any interaction", async () => {
    const insert = vi.fn().mockResolvedValue(undefined);
    setMarketingPageEventInserterForTests(insert);
    render(<MemoryRouter initialEntries={["/learn/cmms?utm_source=quiet-visit"]}>
      <MarketingAttributionTracker />
    </MemoryRouter>);

    expect(getPendingMarketingEventInsertsForTests()).toEqual([
      expect.objectContaining({
        event_type: "page_view",
        page_slug: "cmms",
        metadata: expect.objectContaining({ source_path: "/learn/cmms", utm_source: "quiet-visit" }),
      }),
    ]);
    expect(insert).not.toHaveBeenCalled();
    expect(flushIdle).toBeTypeOf("function");
    await act(async () => { flushIdle!(); });
    expect(insert).toHaveBeenCalledTimes(1);
  });

  it("retains deduplication when React replays the mount effect", () => {
    setPageViewDedupeStrategy("session");
    window.history.replaceState({}, "", "/learn/mtbf");
    render(<StrictMode><MemoryRouter initialEntries={["/learn/mtbf"]}>
      <MarketingAttributionTracker />
    </MemoryRouter></StrictMode>);
    expect(getPendingMarketingEventInsertsForTests()).toHaveLength(1);
  });

  it("captures each marketing route before navigation and excludes private routes", () => {
    let navigate: ReturnType<typeof useNavigate>;
    function Navigation() { navigate = useNavigate(); return null; }
    render(<MemoryRouter initialEntries={["/learn/cmms"]}>
      <Navigation /><MarketingAttributionTracker />
    </MemoryRouter>);
    act(() => {
      window.history.replaceState({}, "", "/pricing");
      navigate!("/pricing");
    });
    act(() => {
      window.history.replaceState({}, "", "/dashboard");
      navigate!("/dashboard");
    });
    const pending = getPendingMarketingEventInsertsForTests();
    expect(pending.map(event => event.page_slug)).toEqual(["cmms", "pricing"]);
    expect(pending[0].page_url).toContain("/learn/cmms");
    expect(pending[1].page_url).toContain("/pricing");
  });
});