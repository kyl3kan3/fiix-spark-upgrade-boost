import { beforeEach, describe, expect, it, vi } from "vitest";
import { MCP_PAGE } from "@/data/mcpPage";
import { mergeLog } from "./mergeLog";

type Row = Record<string, any>;
let db: Record<string, Row[]>;

/** Minimal in-memory stand-in: only rows of the caller's company are visible, as the live access rules enforce. */
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    rpc: async () => ({ data: db.companyId?.[0]?.id ?? null, error: null }),
    from: (table: string) => {
      const filters: ((row: Row) => boolean)[] = [];
      let write: { insert?: Row[]; update?: Row } = {};
      const run = () => {
        const rows = (db[table] ??= []);
        if (write.insert) {
          const added = write.insert.map((row) => ({ id: `new-${rows.length + 1}`, ...row }));
          rows.push(...added);
          return added;
        }
        const visible = rows.filter((row) => row.company_id !== "other" && filters.every((test) => test(row)));
        if (write.update) visible.forEach((row) => Object.assign(row, write.update));
        return visible;
      };
      const q: any = {
        select: () => q,
        order: () => q,
        range: () => q,
        eq: (key: string, value: unknown) => (filters.push((row) => row[key] === value), q),
        in: (key: string, values: unknown[]) => (filters.push((row) => values.includes(row[key])), q),
        insert: (rows: Row | Row[]) => ((write = { insert: [rows].flat() }), q),
        update: (row: Row) => ((write = { update: row }), q),
        single: async () => ({ data: run()[0], error: null }),
        maybeSingle: async () => ({ data: run()[0] ?? null, error: null }),
        then: (done: any, failed: any) => Promise.resolve({ data: run(), error: null }).then(done, failed),
      };
      return q;
    },
  }),
}));

import server from "./index";
import createAssets from "./tools/create-assets";
import createWorkOrder from "./tools/create-work-order";
import logMaintenance from "./tools/log-maintenance";
import updateLocation from "./tools/update-location";

const ctx: any = { isAuthenticated: () => true, getUserId: () => "user", getToken: () => "token" };
const call = (tool: any, input: Row) => tool.handler(input, ctx);
const ours = "11111111-1111-4111-8111-111111111111";
const theirs = "22222222-2222-4222-8222-222222222222";

beforeEach(() => {
  vi.stubEnv("SUPABASE_URL", "https://db.test");
  vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "key");
  db = {
    companyId: [{ id: "company" }],
    companies: [{ id: "company", timezone: "America/Chicago" }],
    locations: [{ id: ours, company_id: "company", name: "Plant", parent_id: null }, { id: theirs, company_id: "other", name: "Rival" }],
    assets: [{ id: ours, company_id: "company", name: "Boiler" }, { id: theirs, company_id: "other", name: "Rival pump" }],
  };
});

describe("saving records from ChatGPT", () => {
  it("adds assets at their location and does not duplicate them when repeated", async () => {
    const input = { assets: [{ name: "Pump", location_id: ours }] };
    expect((await call(createAssets, input)).structuredContent.created).toHaveLength(1);
    const again = await call(createAssets, input);
    expect(again.structuredContent).toMatchObject({ created: [], skipped: [{ name: "Pump" }] });
    expect(db.assets.at(-1)).toMatchObject({ location_id: ours, company_id: "company" });
  });

  it("refuses links to another company's records", async () => {
    await expect(call(createAssets, { assets: [{ name: "Pump", location_id: theirs }] })).rejects.toThrow("Not found");
    await expect(call(logMaintenance, { logs: [{ date: "2025-03-04", tasks: [{ description: "Oil", asset_id: theirs }] }] })).rejects.toThrow("Not found");
    expect(db.assets).toHaveLength(2);
    expect(db.daily_logs ?? []).toHaveLength(0);
  });

  it("keeps a past maintenance date and adds to that day's log", async () => {
    await call(logMaintenance, { logs: [{ date: "2025-03-04", tasks: [{ description: "Changed oil", asset_id: ours }], notes: "First" }] });
    await call(logMaintenance, { logs: [{ date: "2025-03-04", tasks: [{ description: "Changed belt" }], notes: "Second" }] });
    expect(db.daily_logs).toHaveLength(1);
    expect(db.daily_logs[0]).toMatchObject({
      date: "2025-03-04", company_id: "company", notes: "First\n\nSecond",
      tasks: [{ description: "Changed oil", assetId: ours, completed: true }, { description: "Changed belt" }],
    });
  });

  it("ignores exact repeats of a maintenance log", () => {
    const log = { date: "2025-03-04", technician: "Sam", tasks: [{ description: "Changed oil" }], notes: "Done" };
    const once = mergeLog(null, log);
    expect(mergeLog(once, log)).toEqual(once);
  });

  it("stores a date-only due date on the company's calendar day", async () => {
    await call(createWorkOrder, { title: "Inspect", due_date: "2026-10-27" });
    expect(db.work_orders[0].due_date).toBe("2026-10-27T17:00:00.000Z");
    await expect(call(createWorkOrder, { title: "Inspect", due_date: "2026-02-31" })).rejects.toThrow("not a real date");
  });

  it("refuses to place a location inside its own child", async () => {
    const child = "33333333-3333-4333-8333-333333333333";
    db.locations.push({ id: child, company_id: "company", name: "Room", parent_id: ours });
    await expect(call(updateLocation, { id: ours, parent_id: child })).rejects.toThrow("inside itself");
  });

  it("explains when the connected account has no company", async () => {
    db.companyId = [];
    await expect(call(createAssets, { assets: [{ name: "Pump" }] })).rejects.toThrow("not linked to a company");
  });

  it("publishes exactly the tools the public page describes, with no delete tool", () => {
    const names = (server as any).tools.map((tool: any) => tool.name).sort();
    expect(names).toEqual(MCP_PAGE.tools.map((tool) => tool.name).sort());
    expect(names.filter((name: string) => /delete|remove/.test(name))).toEqual([]);
  });
});
