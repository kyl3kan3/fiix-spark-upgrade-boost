import { describe, expect, it } from "vitest";
import { FLAT_TIER_ATF_LINES } from "@/components/marketing/PricingFlatTierBreakdown";

describe("PricingFlatTierBreakdown ATF copy", () => {
  it("lists published flat-tier seat and Starter limits", () => {
    expect(FLAT_TIER_ATF_LINES).toEqual([
      "Starter: $49/mo = 2 seats, 50 assets, 100 WOs/mo",
      "Pro: $129/mo = 4 seats",
      "Business: $299/mo = 4 seats + $15/extra seat",
    ]);
  });
});