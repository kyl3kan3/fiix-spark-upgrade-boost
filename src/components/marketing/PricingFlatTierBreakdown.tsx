import { PLAN_BY_TIER } from "@/data/productCatalog";

const { starter, pro, business } = PLAN_BY_TIER;

/**
 * Above-the-fold flat account tier lines — numbers sourced from productCatalog only.
 * Visible copy and screen-reader text stay in sync for crawlers and buyers.
 */
export const FLAT_TIER_ATF_LINES = [
  `Starter: $${starter.monthlyPrice}/mo = ${starter.includedSeats} seats, ${starter.assetLimit} assets, ${starter.monthlyWorkOrderLimit} WOs/mo`,
  `Pro: $${pro.monthlyPrice}/mo = ${pro.includedSeats} seats`,
  `Business: $${business.monthlyPrice}/mo = ${business.includedSeats} seats + $${business.extraSeatMonthlyPrice}/extra seat`,
] as const;

export const FLAT_TIER_ATF_INTRO =
  "Flat account pricing: each plan lists a monthly price, included seats, and published capacity limits—not a per-technician seat rate.";

const PricingFlatTierBreakdown = () => (
  <section
    aria-labelledby="flat-tier-breakdown-heading"
    className="container mx-auto max-w-3xl px-4 pb-6"
  >
    <h2 id="flat-tier-breakdown-heading" className="sr-only">
      MaintenEase flat account tier breakdown
    </h2>
    <p className="text-center text-sm text-muted-foreground leading-relaxed">{FLAT_TIER_ATF_INTRO}</p>
    <ul className="mt-4 space-y-2 rounded-xl border border-primary/25 bg-primary/5 px-4 py-4 text-sm text-foreground md:px-6">
      {FLAT_TIER_ATF_LINES.map((line) => (
        <li key={line} className="font-medium tabular-nums">
          {line}
        </li>
      ))}
    </ul>
  </section>
);

export default PricingFlatTierBreakdown;