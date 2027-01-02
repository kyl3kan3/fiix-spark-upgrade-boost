import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { initWebMcp } from "./webmcp";

type Tool = { name: string; execute: (args: Record<string, unknown>) => Promise<{ content: { text: string }[] }> };
const assign = vi.fn();
let openPage: Tool;

beforeEach(() => {
  assign.mockReset();
  vi.stubGlobal("location", { ...window.location, assign });
  Object.defineProperty(navigator, "modelContext", {
    configurable: true,
    value: { provideContext: ({ tools }: { tools: Tool[] }) => { openPage = tools.find((t) => t.name === "open_page")!; } },
  });
  initWebMcp();
});
afterEach(() => vi.unstubAllGlobals());

it.each(["/\\evil.com", "//evil.com", "/\t/evil.com", "https://evil.com", "/.//evil.com"])("refuses to leave the site for %j", async (path) => {
  const result = await openPage.execute({ path });
  expect(result.content[0].text).toMatch(/^Rejected/);
  expect(assign).not.toHaveBeenCalled();
});

it("opens pages on this site", async () => {
  await openPage.execute({ path: "/learn/preventive-maintenance?a=1" });
  expect(assign).toHaveBeenCalledWith("/learn/preventive-maintenance?a=1");
});
