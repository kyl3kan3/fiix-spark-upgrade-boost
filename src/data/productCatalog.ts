import { TRIAL_CANCEL_BY_DAY, TRIAL_DAYS } from "@/constants/trial";

export const SITE_ORIGIN = "https://maintenease.com";
export const PRICING_URL = `${SITE_ORIGIN}/pricing`;
export const PRODUCT_NAME = "MaintenEase CMMS";
export const PRODUCT_LAST_MODIFIED = "2026-12-18";
export const PRICE_CURRENCY = "USD";
export const EXTRA_BUSINESS_SEAT_MONTHLY = 15;
export const PRODUCT_TRIAL_DAYS = TRIAL_DAYS;
export const PRODUCT_TRIAL_CANCEL_BY_DAY = TRIAL_CANCEL_BY_DAY;
export const PRODUCT_OPERATOR_NAME = "Decent4";
export const PRODUCT_CONTACT_EMAIL = "support@maintenease.com";
export const PRODUCT_SUPPORT_SUMMARY =
  "Starter includes email support, Pro includes priority email support, and Business includes email and chat support.";
export const PRODUCT_TRIAL_SUMMARY = `Every MaintenEase plan starts with a ${PRODUCT_TRIAL_DAYS}-day free trial. A card is required. Cancel before day ${PRODUCT_TRIAL_CANCEL_BY_DAY} to avoid a charge. There is no permanent free plan.`;
export const PRODUCT_BILLING_SUMMARY =
  "Published monthly and annual billing are available for Starter, Pro, and Business.";

export type PlanTier = "starter" | "pro" | "business";

export type ProductPlan = {
  tier: PlanTier;
  name: string;
  monthlyPrice: number;
  annualPrice: number;
  includedSeats: number;
  extraSeatMonthlyPrice: number | null;
  assetLimit: number | null;
  monthlyWorkOrderLimit: number | null;
  description: string;
  popular?: boolean;
  capabilities: {
    analytics: boolean;
    automations: boolean;
    api: boolean;
    sso: boolean;
    predictiveMaintenance: boolean;
    lubricantTracking: boolean;
    partsInventory: boolean;
    meterBasedPm: boolean;
    bulkPmGeneration: boolean;
    purchasing: boolean;
    failureDowntimeCodes: boolean;
    mobilePwaOffline: boolean;
  };
  featureLabels: string[];
};

export const PRODUCT_PLANS: ProductPlan[] = [
  {
    tier: "starter",
    name: "Starter",
    monthlyPrice: 49,
    annualPrice: 490,
    includedSeats: 2,
    extraSeatMonthlyPrice: null,
    assetLimit: 50,
    monthlyWorkOrderLimit: 100,
    description: "For small teams getting organized.",
    capabilities: {
      analytics: false,
      automations: false,
      api: false,
      sso: false,
      predictiveMaintenance: false,
      lubricantTracking: false,
      partsInventory: false,
      meterBasedPm: false,
      bulkPmGeneration: false,
      purchasing: false,
      failureDowntimeCodes: false,
      mobilePwaOffline: false,
    },
    featureLabels: [
      "2 included seats",
      "Up to 50 assets",
      "100 work orders/mo",
      "Mobile access",
      "Email support",
    ],
  },
  {
    tier: "pro",
    name: "Pro",
    monthlyPrice: 129,
    annualPrice: 1290,
    includedSeats: 4,
    extraSeatMonthlyPrice: null,
    assetLimit: 500,
    monthlyWorkOrderLimit: 2_000,
    description: "For growing maintenance teams.",
    popular: true,
    capabilities: {
      analytics: true,
      automations: true,
      api: false,
      sso: false,
      predictiveMaintenance: true,
      lubricantTracking: true,
      partsInventory: true,
      meterBasedPm: true,
      bulkPmGeneration: true,
      purchasing: true,
      failureDowntimeCodes: true,
      mobilePwaOffline: true,
    },
    featureLabels: [
      "4 included seats",
      "Up to 500 assets",
      "2,000 work orders/mo",
      "Lubricant catalog & inventory",
      "Parts inventory & low-stock alerts",
      "Meter readings & meter-based PM",
      "Purchasing & PO receiving",
      "Failure/downtime codes & MTTR",
      "Mobile PWA, offline jobs & scan",
      "Predictive maintenance",
      "Full analytics & reports",
      "Automations",
      "Priority email support",
    ],
  },
  {
    tier: "business",
    name: "Business",
    monthlyPrice: 299,
    annualPrice: 2990,
    includedSeats: 4,
    extraSeatMonthlyPrice: EXTRA_BUSINESS_SEAT_MONTHLY,
    assetLimit: null,
    monthlyWorkOrderLimit: null,
    description: "For larger organizations and higher-volume operations.",
    capabilities: {
      analytics: true,
      automations: true,
      api: true,
      sso: true,
      predictiveMaintenance: true,
      lubricantTracking: true,
      partsInventory: true,
      meterBasedPm: true,
      bulkPmGeneration: true,
      purchasing: true,
      failureDowntimeCodes: true,
      mobilePwaOffline: true,
    },
    featureLabels: [
      "4 included seats",
      "$15/extra seat/mo",
      "Unlimited assets",
      "Unlimited work orders",
      "Predictive maintenance",
      "Full analytics & exports",
      "Automations + API",
      "SSO",
      "Email + chat support",
    ],
  },
];

export const PLAN_BY_TIER = Object.fromEntries(
  PRODUCT_PLANS.map((plan) => [plan.tier, plan]),
) as Record<PlanTier, ProductPlan>;

export const PRODUCT_DESCRIPTION =
  "Cloud maintenance management software for work orders, assets, preventive maintenance, inspections, reporting, and equipment risk prioritization.";

export const COMMON_PLAN_FACTS = [
  `${TRIAL_DAYS}-day free trial on every plan`,
  `Card required — cancel before day ${TRIAL_CANCEL_BY_DAY} to avoid a charge`,
  "Free onboarding and data import",
  "Unlimited locations, asset images, and mobile access",
];

export const PRICING_SUMMARY = PRODUCT_PLANS.map(
  (plan) => `${plan.name} $${plan.monthlyPrice}/month (${plan.includedSeats} included seats)`,
).join(", ");

export const PLAN_CAPACITY_SUMMARY =
  "Starter supports up to 50 assets and 100 work orders per month. Pro supports up to 500 assets and 2,000 work orders per month. Business includes unlimited assets and unlimited work orders.";

export const PLAN_SEAT_SUMMARY =
  "Starter includes 2 seats, Pro includes 4 seats, and Business includes 4 seats. Extra seats are $15 per month each on Business only.";

/** Visible on /pricing — Pro and Business share the same included seat count. */
export const PLAN_SEAT_PRICING_NOTE =
  "Pro and Business both include 4 seats. Extra seats ($15/mo each) are available on Business only.";

export type MaintenEaseTeamPrice = {
  plan: ProductPlan;
  teamSize: number;
  extraSeats: number;
  monthlyPrice: number;
};

/**
 * Lowest published monthly plan that can cover the requested seat count.
 * Capacity needs can still require a higher plan, which the UI states clearly.
 */
export function getMaintenEaseTeamPrice(rawTeamSize: number): MaintenEaseTeamPrice {
  const teamSize = Math.max(1, Math.round(rawTeamSize));
  if (teamSize <= PLAN_BY_TIER.starter.includedSeats) {
    return { plan: PLAN_BY_TIER.starter, teamSize, extraSeats: 0, monthlyPrice: PLAN_BY_TIER.starter.monthlyPrice };
  }
  if (teamSize <= PLAN_BY_TIER.pro.includedSeats) {
    return { plan: PLAN_BY_TIER.pro, teamSize, extraSeats: 0, monthlyPrice: PLAN_BY_TIER.pro.monthlyPrice };
  }

  const plan = PLAN_BY_TIER.business;
  const extraSeats = teamSize - plan.includedSeats;
  return {
    plan,
    teamSize,
    extraSeats,
    monthlyPrice: plan.monthlyPrice + extraSeats * EXTRA_BUSINESS_SEAT_MONTHLY,
  };
}

const organizationId = `${SITE_ORIGIN}/#organization`;
const brandId = `${SITE_ORIGIN}/#brand`;

export const ORGANIZATION_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": organizationId,
  name: "MaintenEase",
  url: `${SITE_ORIGIN}/`,
  logo: {
    "@type": "ImageObject",
    url: `${SITE_ORIGIN}/favicon.png`,
    contentUrl: `${SITE_ORIGIN}/favicon.png`,
    caption: "MaintenEase logo",
  },
  brand: { "@id": brandId },
  knowsAbout: [
    { "@type": "Thing", name: "CMMS", sameAs: "https://en.wikipedia.org/wiki/Computerized_maintenance_management_system" },
    { "@type": "Thing", name: "Preventive maintenance", sameAs: "https://en.wikipedia.org/wiki/Preventive_maintenance" },
    { "@type": "Thing", name: "Work order management", sameAs: "https://en.wikipedia.org/wiki/Work_order" },
    { "@type": "Thing", name: "Predictive maintenance", sameAs: "https://en.wikipedia.org/wiki/Predictive_maintenance" },
    { "@type": "Thing", name: "Asset management", sameAs: "https://en.wikipedia.org/wiki/Asset_management" },
  ],
  parentOrganization: {
    "@type": "Organization",
    name: "Decent4",
    url: "https://decent4.com/",
  },
  sameAs: [
    "https://decent4.com/work/maintenease/",
    "https://decent4.com/",
  ],
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "customer support",
    email: PRODUCT_CONTACT_EMAIL,
    url: `${SITE_ORIGIN}/support`,
  },
};

export const BRAND_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "Brand",
  "@id": brandId,
  name: "MaintenEase",
  url: `${SITE_ORIGIN}/`,
  logo: `${SITE_ORIGIN}/favicon.png`,
};

export const WEBSITE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE_ORIGIN}/#website`,
  name: "MaintenEase",
  url: `${SITE_ORIGIN}/`,
  dateModified: "2026-12-02",
  speakable: {
    "@type": "SpeakableSpecification",
    cssSelector: ["h1", "main p:first-of-type"],
  },
  publisher: { "@id": organizationId },
  inLanguage: "en-US",
};

export const PLAN_OFFERS_JSON_LD = PRODUCT_PLANS.flatMap((plan) => [
  {
    "@type": "Offer",
    "@id": `${PRICING_URL}#${plan.tier}-monthly`,
    name: `${plan.name} monthly subscription (${plan.includedSeats} included seats${plan.extraSeatMonthlyPrice ? `, plus $${plan.extraSeatMonthlyPrice}/month per extra seat` : ""})`,
    url: `${PRICING_URL}#plan-${plan.tier}`,
    price: String(plan.monthlyPrice),
    priceCurrency: PRICE_CURRENCY,
    availability: "https://schema.org/InStock",
    seller: { "@id": organizationId },
    category: "SaaS subscription",
    priceSpecification: {
      "@type": "UnitPriceSpecification",
      price: String(plan.monthlyPrice),
      priceCurrency: PRICE_CURRENCY,
      billingDuration: "P1M",
    },
  },
  {
    "@type": "Offer",
    "@id": `${PRICING_URL}#${plan.tier}-annual`,
    name: `${plan.name} annual subscription (${plan.includedSeats} included seats${plan.extraSeatMonthlyPrice ? `, plus $${plan.extraSeatMonthlyPrice}/month per extra seat` : ""})`,
    url: `${PRICING_URL}#plan-${plan.tier}`,
    price: String(plan.annualPrice),
    priceCurrency: PRICE_CURRENCY,
    availability: "https://schema.org/InStock",
    seller: { "@id": organizationId },
    category: "SaaS subscription",
    priceSpecification: {
      "@type": "UnitPriceSpecification",
      price: String(plan.annualPrice),
      priceCurrency: PRICE_CURRENCY,
      billingDuration: "P1Y",
    },
  },
]);

export const PRODUCT_JSON_LD = {
  "@context": "https://schema.org",
  // Product keeps the plan offers eligible as product snippets; SoftwareApplication
  // tells crawlers the thing being sold is a web app. No aggregateRating or review
  // is emitted because there is no first-party rating data to back one.
  "@type": ["Product", "SoftwareApplication"],
  "@id": `${PRICING_URL}#product`,
  name: PRODUCT_NAME,
  description: PRODUCT_DESCRIPTION,
  url: PRICING_URL,
  category: "CMMS software subscription",
  applicationCategory: "BusinessApplication",
  applicationSubCategory: "CMMS",
  operatingSystem: "Web",
  inLanguage: "en-US",
  dateModified: PRODUCT_LAST_MODIFIED,
  image: {
    "@type": "ImageObject",
    contentUrl: `${SITE_ORIGIN}/og-image.png?v=5`,
    caption: "MaintenEase CMMS subscription plans",
  },
  brand: { "@id": brandId },
  manufacturer: { "@id": organizationId },
  offers: PLAN_OFFERS_JSON_LD,
};

export function buildItemListJsonLd(
  name: string,
  url: string,
  items: { name: string; url: string; description?: string }[],
) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    url,
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      url: item.url,
      ...(item.description ? { description: item.description } : {}),
    })),
  };
}
