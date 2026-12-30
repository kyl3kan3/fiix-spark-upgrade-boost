import { describe, expect, it } from "vitest";
import { currentNavHref, filterNavItems, NAV_GROUPS, NAV_ITEMS } from "@/components/shell/navConfig";

describe("navConfig", () => {
  it("includes Pro-gated nav items for an active Pro subscription", () => {
    const visible = filterNavItems("admin", { is_active: true, tier: "pro" });
    const hrefs = visible.map((item) => item.href);
    expect(hrefs).toContain("/automations");
    expect(hrefs).toContain("/parts");
    expect(hrefs).toContain("/lubricants");
    expect(hrefs).not.toContain("/api-keys");
  });

  it("hides technician-restricted items for technicians", () => {
    const visible = filterNavItems("technician", { is_active: true, tier: "pro" });
    const hrefs = visible.map((item) => item.href);
    expect(hrefs).not.toContain("/billing");
    expect(hrefs).not.toContain("/import");
  });

  it("keeps each group together, so no heading shows twice", () => {
    const headings = NAV_ITEMS.map((item) => item.group).filter((group, i, all) => group !== all[i - 1]);
    expect(headings).toEqual(NAV_GROUPS);
  });

  it("marks only the closest page as current", () => {
    expect(currentNavHref("/checklists/due", NAV_ITEMS)).toBe("/checklists/due");
    expect(currentNavHref("/checklists/42", NAV_ITEMS)).toBe("/checklists");
    expect(currentNavHref("/work-orders/new", NAV_ITEMS)).toBe("/work-orders");
    expect(currentNavHref("/profile", NAV_ITEMS)).toBeUndefined();
  });
});
