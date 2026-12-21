import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const source = readFileSync(resolve(process.cwd(), "src/pages/PricingPage.tsx"), "utf8");

describe("PricingPage SEO meta", () => {
  it("keeps title within 60 characters and description within 160", () => {
    const title = source.match(/<title>([^<]+)<\/title>/)?.[1];
    const description = source.match(/<meta name="description" content="([^"]+)"/)?.[1];
    expect(title).toBe("CMMS Pricing — Account Plans from $49/mo | MaintenEase");
    expect(title!.length).toBeLessThanOrEqual(60);
    expect(description!.length).toBeLessThanOrEqual(160);
    expect(description!.length).toBeGreaterThanOrEqual(50);
    expect(description).toContain("Starter $49/month");
  });
});