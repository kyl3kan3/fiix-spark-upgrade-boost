import { describe, expect, it } from "vitest";
import { classifySeoPath, normalizeSeoPath, redirectForPath } from "@/lib/seoRouting";

describe("SEO route policy", () => {
  it.each([
    "/",
    "/pricing",
    "/facility-management",
    "/mcp",
    "/support",
    "/solutions/asset-management-software",
    "/learn/preventive-maintenance",
    "/compare/maintenease-vs-fiix",
    "/templates",
    "/templates/maintenance-log-template",
    "/templates/preliminary-hazard-analysis-template",
    "/learn/infrared-thermography-inspection",
    "/tools/maintenance-sop-generator",
    "/tools/root-cause-fishbone-generator",
    "/tools/mtbf-calculator",
    "/blog/the-ultimate-guide-to-modern-work-order-management-in-2026",
  ])("marks %s as indexable", (path) => {
    expect(classifySeoPath(path)).toBe("indexable");
  });

  it.each([
    "/auth",
    "/forgot-password",
    "/dashboard",
    "/assets/asset-123",
    "/admin/seo-index",
    "/settings/notifications",
    "/locations/location-123/edit",
  ])("marks %s as noindex", (path) => {
    expect(classifySeoPath(path)).toBe("noindex");
  });

  it.each(["/r/acme-facilities", "/r/maintenease-qa-test"])(
    "marks public request portal %s as noindex (marketing SPA shell)",
    (path) => {
      expect(classifySeoPath(path)).toBe("noindex");
    },
  );

  it.each([
    "/feature/work-orders",
    "/does-not-exist",
    "/solutions/too/many-segments",
    "/solutions/plausible-but-unknown",
    "/learn/industrial-preventive-maintenance",
    "/blog/industrial-maintenance-optimization",
    "/tools/unknown-generator",
    "/api/private",
  ]) (
    "marks %s as not found",
    (path) => {
      expect(classifySeoPath(path)).toBe("not-found");
    },
  );

  it("normalizes duplicate and trailing slashes", () => {
    expect(normalizeSeoPath("pricing///")).toBe("/pricing");
  });

  it("maps legacy routes to one canonical destination", () => {
    expect(redirectForPath("/privacy-policy/")).toEqual({ location: "/privacy", status: 301 });
    expect(redirectForPath("/signup")).toEqual({ location: "/auth?signup=true", status: 302 });
    expect(redirectForPath("/blog/how-to-build-an-industrial-preventive-maintenance-plan-in-2026")).toEqual({
      location: "/learn/preventive-maintenance",
      status: 301,
    });
    expect(redirectForPath("/blog/preventative-maintenance-guide/")).toEqual({
      location: "/learn/preventive-maintenance",
      status: 301,
    });
    expect(redirectForPath("/learn/asset-management")).toEqual({
      location: "/solutions/asset-management-software",
      status: 301,
    });
    expect(redirectForPath("/pricing")).toBeNull();
  });
});
