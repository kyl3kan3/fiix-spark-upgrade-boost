import { PLAN_BY_TIER, PRODUCT_TRIAL_SUMMARY, getMaintenEaseTeamPrice } from "./productCatalog";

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
    q: "Is there a free version of MaintenEase or a free trial?",
    a: `${PRODUCT_TRIAL_SUMMARY} Onboarding and CSV import assistance are included.`,
  },
  {
    q: "Can four technicians manage maintenance for under $150 a month?",
    a: `Yes. MaintenEase Pro costs $${pro.monthlyPrice}/month total for ${pro.includedSeats} seats. It includes parts inventory, meter-based preventive maintenance and offline mobile jobs for up to ${pro.assetLimit} assets and ${pro.monthlyWorkOrderLimit?.toLocaleString("en-US")} work orders per month. If a supervisor also needs a login, budget for five seats.`,
  },
  {
    q: "How much does a fifth seat cost?",
    a: `Five seats require ${fiveSeats.plan.name} at $${fiveSeats.monthlyPrice}/month total. That covers the $${fiveSeats.plan.monthlyPrice} base plan and one $${fiveSeats.plan.extraSeatMonthlyPrice} seat. You cannot add a seat to Pro.`,
  },
  {
    q: "Do people who submit maintenance requests need paid seats?",
    a: "No. People who only submit requests through the public portal do not need a paid seat. You can accept requests from any number of people on every plan.",
  },
  {
    q: "Which plan includes predictive maintenance and parts inventory?",
    a: `Pro (${usd(pro.monthlyPrice)}/month) and Business (${usd(business.monthlyPrice)}/month) include predictive risk scoring, parts and lubricant inventory, meter-based preventive maintenance, purchasing, failure codes and offline mobile access.`,
  },
  {
    q: "Do I save money with annual CMMS billing?",
    a: `Yes. Starter costs ${usd(starter.annualPrice)}/year, Pro costs ${usd(pro.annualPrice)}/year and Business costs ${usd(business.annualPrice)}/year. Each annual base plan saves two months of monthly payments.`,
  },
];
