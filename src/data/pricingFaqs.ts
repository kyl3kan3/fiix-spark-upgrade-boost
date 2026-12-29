import {
  PLAN_BY_TIER,
  PLAN_CAPACITY_SUMMARY,
  PLAN_SEAT_SUMMARY,
  PRODUCT_TRIAL_SUMMARY,
  getMaintenEaseTeamPrice,
} from "./productCatalog";

const { starter, pro, business } = PLAN_BY_TIER;
const usd = (amount: number) => `$${amount.toLocaleString("en-US")}`;
const fiveSeats = getMaintenEaseTeamPrice(5);

// Shared by the visible pricing FAQ, FAQPage markup and /pricing.md.
export const PRICING_FAQS = [
  {
    q: "How much does MaintenEase CMMS cost per month?",
    a: `Starter costs ${usd(starter.monthlyPrice)}/month for ${starter.includedSeats} seats. Pro costs ${usd(pro.monthlyPrice)}/month for ${pro.includedSeats} seats. Business costs ${usd(business.monthlyPrice)}/month for ${business.includedSeats} seats with unlimited assets and work orders. Only Business lets you add seats, at $${business.extraSeatMonthlyPrice}/month each.`,
  },
  {
    q: "How is MaintenEase pricing different from per-seat CMMS tools like MaintainX or UpKeep?",
    a: `MaintainX and UpKeep publish per-user or per-seat monthly pricing on their official pricing pages, so the recurring bill usually scales with each paid login. MaintenEase sells flat account plans with included seats instead: Starter ${usd(starter.monthlyPrice)}/month (${starter.includedSeats} seats), Pro ${usd(pro.monthlyPrice)}/month (${pro.includedSeats} seats), and Business ${usd(business.monthlyPrice)}/month (${business.includedSeats} seats, then $${business.extraSeatMonthlyPrice}/month per extra seat on Business only). ${PLAN_SEAT_SUMMARY} ${PLAN_CAPACITY_SUMMARY} Use the team cost table on this page or the CMMS cost calculator to compare totals for your crew size.`,
  },
  {
    q: "How does MaintenEase compare to quote-based CMMS pricing like Limble?",
    a: `Limble describes Standard, Premium+, and Enterprise on its public pricing page but sends buyers to a calculator or quote for dollar amounts rather than publishing fixed monthly prices. MaintenEase lists monthly account prices, included seats, and capacity limits on this page. ${PLAN_CAPACITY_SUMMARY} Request Limble's written quote for your team size, then compare it with the published MaintenEase totals above.`,
  },
  {
    q: "Is there a free version of MaintenEase or a free trial?",
    a: `${PRODUCT_TRIAL_SUMMARY} Onboarding and CSV import assistance are included.`,
  },
  {
    q: "Can four technicians manage maintenance for under $150 a month?",
    a: `Yes. MaintenEase Pro costs $${pro.monthlyPrice}/month total for ${pro.includedSeats} seats. It includes parts inventory, meter-based preventive maintenance and offline mobile jobs for up to ${pro.assetLimit} assets and ${pro.monthlyWorkOrderLimit?.toLocaleString("en-US")} work orders per month. If a supervisor also needs a login, budget for five seats.`,
  },
  {
    q: "How much does a fifth seat cost?",
    a: `Five seats require ${fiveSeats.plan.name} at $${fiveSeats.monthlyPrice}/month total. That covers the $${fiveSeats.plan.monthlyPrice} Business base plan (${fiveSeats.plan.includedSeats} seats) and one $${fiveSeats.plan.extraSeatMonthlyPrice} seat. You cannot add a seat to Pro.`,
  },
  {
    q: "Do people who submit maintenance requests need paid seats?",
    a: "No. People who only submit requests through the public portal do not need a paid seat. You can accept requests from any number of people on every plan.",
  },
  {
    q: "Which plan includes predictive maintenance and parts inventory?",
    a: `Pro (${usd(pro.monthlyPrice)}/month for ${pro.includedSeats} seats) and Business (${usd(business.monthlyPrice)}/month for ${business.includedSeats} seats) include predictive risk scoring, parts and lubricant inventory, meter-based preventive maintenance, purchasing, failure codes and offline mobile access.`,
  },
  {
    q: "Do I save money with annual CMMS billing?",
    a: `Yes. Starter costs ${usd(starter.annualPrice)}/year (2 seats), Pro costs ${usd(pro.annualPrice)}/year (4 seats) and Business costs ${usd(business.annualPrice)}/year (4 seats). Each annual base plan saves two months of monthly payments.`,
  },
];
