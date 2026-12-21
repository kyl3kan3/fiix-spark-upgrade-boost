import { describe, expect, it } from "vitest";
import { getSolution } from "@/data/solutions";
import { PRICING_FAQS } from "@/data/pricingFaqs";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  ORGANIZATION_JSON_LD,
  PLAN_OFFERS_JSON_LD,
  PRODUCT_JSON_LD,
  PRODUCT_PLANS,
  PRODUCT_SUPPORT_SUMMARY,
  PRODUCT_TRIAL_SUMMARY,
  PRODUCT_TRIAL_DAYS,
  PRODUCT_BILLING_SUMMARY,
  getMaintenEaseTeamPrice,
} from "@/data/productCatalog";

describe("product catalog", () => {
  it("keeps monthly and annual offers synchronized with every visible plan", () => {
    expect(PLAN_OFFERS_JSON_LD).toHaveLength(PRODUCT_PLANS.length * 2);

    for (const plan of PRODUCT_PLANS) {
      const monthly = PLAN_OFFERS_JSON_LD.find((offer) => offer["@id"].endsWith(`#${plan.tier}-monthly`));
      const annual = PLAN_OFFERS_JSON_LD.find((offer) => offer["@id"].endsWith(`#${plan.tier}-annual`));

      expect(monthly?.price).toBe(String(plan.monthlyPrice));
      expect(monthly?.priceCurrency).toBe("USD");
      expect(monthly?.availability).toBe("https://schema.org/InStock");
      expect(monthly?.priceSpecification.billingDuration).toBe("P1M");
      expect(annual?.price).toBe(String(plan.annualPrice));
      expect(annual?.priceSpecification.billingDuration).toBe("P1Y");
    }
  });

  it("uses the correct account plan and Business extra-seat price", () => {
    expect(getMaintenEaseTeamPrice(1).monthlyPrice).toBe(49);
    expect(getMaintenEaseTeamPrice(2).monthlyPrice).toBe(49);
    expect(getMaintenEaseTeamPrice(3).monthlyPrice).toBe(129);
    expect(getMaintenEaseTeamPrice(4).monthlyPrice).toBe(129);
    expect(getMaintenEaseTeamPrice(5).monthlyPrice).toBe(314);
    expect(getMaintenEaseTeamPrice(8).monthlyPrice).toBe(359);
  });

  it("does not invent aggregate ratings or reviews", () => {
    expect(PRODUCT_JSON_LD).not.toHaveProperty("aggregateRating");
    expect(PRODUCT_JSON_LD).not.toHaveProperty("review");
    expect(PRODUCT_JSON_LD.offers).toHaveLength(PRODUCT_PLANS.length * 2);
  });

  it("declares organization knowsAbout topics on the homepage schema", () => {
    expect(ORGANIZATION_JSON_LD.knowsAbout).toEqual([
      {
        "@type": "Thing",
        name: "CMMS",
        sameAs: "https://en.wikipedia.org/wiki/Computerized_maintenance_management_system",
      },
      {
        "@type": "Thing",
        name: "Preventive maintenance",
        sameAs: "https://en.wikipedia.org/wiki/Preventive_maintenance",
      },
      {
        "@type": "Thing",
        name: "Work order management",
        sameAs: "https://en.wikipedia.org/wiki/Work_order",
      },
      {
        "@type": "Thing",
        name: "Predictive maintenance",
        sameAs: "https://en.wikipedia.org/wiki/Predictive_maintenance",
      },
      {
        "@type": "Thing",
        name: "Asset management",
        sameAs: "https://en.wikipedia.org/wiki/Asset_management",
      },
    ]);
    expect(ORGANIZATION_JSON_LD.parentOrganization).toEqual({
      "@type": "Organization",
      name: "Decent4",
      url: "https://decent4.com/",
    });
  });

  it("keeps trial and support policy tied to the published catalog", () => {
    expect(PRODUCT_TRIAL_SUMMARY).toContain("7-day free trial");
    expect(PRODUCT_TRIAL_DAYS).toBe(7);
    expect(PRODUCT_TRIAL_SUMMARY).toContain("before day 8");
    expect(PRODUCT_SUPPORT_SUMMARY).toContain("Business includes email and chat support");
    expect(PRODUCT_BILLING_SUMMARY).toContain("Starter, Pro, and Business");
    expect(PRODUCT_PLANS.map((plan) => plan.name)).toEqual(["Starter", "Pro", "Business"]);
  });

  it("distinguishes trial terms, four seats, five seats and requesters", () => {
    expect(PRODUCT_TRIAL_SUMMARY).toContain("A card is required");
    expect(PRODUCT_TRIAL_SUMMARY).toContain("no permanent free plan");
    expect(PRICING_FAQS.find(({ q }) => q.includes("free version"))?.a).toContain(PRODUCT_TRIAL_SUMMARY);
    const four = PRICING_FAQS.find(({ q }) => q.includes("four technicians"))?.a;
    expect(four).toContain("$129/month total for 4 seats");
    expect(four).toContain("500 assets and 2,000 work orders");
    const five = PRICING_FAQS.find(({ q }) => q.includes("fifth seat"))?.a;
    expect(five).toContain("Business at $314/month total");
    expect(PRICING_FAQS.find(({ q }) => q.includes("submit maintenance requests"))?.a).toContain("public portal do not need a paid seat");
    const perSeat = PRICING_FAQS.find(({ q }) => q.includes("MaintainX"));
    expect(perSeat?.a).toContain("per-user or per-seat");
    expect(perSeat?.a).toContain("$49/month (2 seats)");
    expect(perSeat?.a).not.toMatch(/rated|review|★/i);
    const limble = PRICING_FAQS.find(({ q }) => q.includes("Limble"));
    expect(limble?.a).toContain("calculator or quote");
    expect(limble?.a).not.toMatch(/\$\d+.*Limble/i);
  });

  it("distinguishes portal requesters from the paying organization", () => {
    const portal = getSolution("maintenance-request-portal");
    expect(portal?.intro).toContain("$49/month");
    expect(portal?.intro).toContain("requires a card from the account holder");
    expect(portal?.faqs.some(({ a }) => a.includes(PRODUCT_TRIAL_SUMMARY))).toBe(true);
    const markdown = readFileSync(resolve("public/solutions/maintenance-request-portal.md"), "utf8");
    expect(markdown).toContain(PRODUCT_TRIAL_SUMMARY);
  });

  it("keeps generated agent and llms pricing facts synchronized", () => {
    const agentCatalog = JSON.parse(readFileSync(resolve("public/api/ai.json"), "utf8"));
    expect(agentCatalog.pricing.plans).toEqual(PRODUCT_PLANS.map((plan) => ({
      name: plan.name,
      monthly_price: plan.monthlyPrice,
      annual_price: plan.annualPrice,
      included_seats: plan.includedSeats,
      additional_seat_monthly_price: plan.extraSeatMonthlyPrice,
      asset_limit: plan.assetLimit,
      monthly_work_order_limit: plan.monthlyWorkOrderLimit,
    })));
    expect(agentCatalog.pricing.trial_summary).toBe(PRODUCT_TRIAL_SUMMARY);
    expect(agentCatalog.pricing.trial_days).toBe(PRODUCT_TRIAL_DAYS);
    expect(agentCatalog.pricing.support_summary).toBe(PRODUCT_SUPPORT_SUMMARY);
    expect(agentCatalog.comparisons.find((entry: { competitor: string }) => entry.competitor === "eMaint")?.competitor_price_per_user_usd).toBeNull();

    const llms = readFileSync(resolve("public/llms.txt"), "utf8");
    expect(llms).toContain(PRODUCT_TRIAL_SUMMARY);
    expect(llms).toContain(PRODUCT_SUPPORT_SUMMARY);

    const webMcp = readFileSync(resolve("src/lib/webmcp.ts"), "utf8");
    expect(webMcp).toContain("PRODUCT_TRIAL_SUMMARY");
    expect(webMcp).toContain("PRODUCT_SUPPORT_SUMMARY");
    expect(webMcp).not.toMatch(/\$49|\$129|\$299|7-day free trial/);
  });
});
