export type SeoPathKind = "indexable" | "noindex" | "not-found";

export type SeoRedirect = {
  location: string;
  status: 301 | 302;
};

const INDEXABLE_ROUTES = new Set([
  "/",
  "/landing",
  "/maintenance-simplified",
  "/facility-management",
  "/pricing",
  "/features",
  "/solutions",
  "/learn",
  "/privacy",
  "/terms",
  "/refund-policy",
  "/sms-opt-in",
  "/blog",
  "/compare",
  "/templates",
  "/mcp",
  "/cmms-cost-calculator",
  "/best-cmms-software-for-small-business",
  "/tools/maintenance-sop-generator",
  "/tools/root-cause-fishbone-generator",
  "/tools/mtbf-calculator",
  "/tools/mro-reorder-point-calculator",
  "/support",
  "/about",
  "/editorial-policy",
  "/sitemap",
]);

const NOINDEX_ROUTES = new Set([
  "/auth",
  "/forgot-password",
  "/reset-password",
  "/unsubscribe",
  "/.lovable/oauth/consent",
]);

const NOINDEX_PREFIXES = [
  "/requests",
  "/dashboard",
  "/vendors",
  "/assets",
  "/work-orders",
  "/inspections",
  "/checklists",
  "/admin",
  "/notifications",
  "/settings",
  "/calendar",
  "/maintenance",
  "/predictive-maintenance",
  "/self-healing",
  "/cost-tracking",
  "/lubricants",
  "/parts",
  "/purchasing",
  "/maintenance-codes",
  "/reports/mttr",
  "/scan",
  "/onboarding",
  "/power-usage",
  "/assistant",
  "/guided-setup",
  "/building-viewer",
  "/import",
  "/team",
  "/locations",
  "/profile",
  "/help",
  "/chat",
  "/reports",
  "/billing",
  "/automations",
  "/api-keys",
  "/sso",
  "/setup",
  "/team-setup",
  "/company-setup",
] as const;

const REDIRECTS: Record<string, SeoRedirect> = {
  "/index": { location: "/", status: 301 },
  "/privacy-policy": { location: "/privacy", status: 301 },
  "/terms-of-service": { location: "/terms", status: 301 },
  "/refunds": { location: "/refund-policy", status: 301 },
  "/sms": { location: "/sms-opt-in", status: 301 },
  "/sitemap.html": { location: "/sitemap.xml", status: 301 },
  "/login": { location: "/auth", status: 302 },
  "/signup": { location: "/auth?signup=true", status: 302 },
  "/blog/how-to-build-an-industrial-preventive-maintenance-plan-in-2026": {
    location: "/learn/preventive-maintenance",
    status: 301,
  },
  "/blog/preventative-maintenance-guide": {
    location: "/learn/preventive-maintenance",
    status: 301,
  },
  "/learn/asset-management": {
    location: "/solutions/asset-management-software",
    status: 301,
  },
  "/compare/best-cmms-for-small-business": {
    location: "/best-cmms-software-for-small-business",
    status: 301,
  },
  "/compare/best-cmms-software-for-small-business": {
    location: "/best-cmms-software-for-small-business",
    status: 301,
  },
  "/pricing/trial": {
    location: "/pricing",
    status: 301,
  },
};

const GENERATED_INDEXABLE_ROUTE_SET = new Set<string>(GENERATED_INDEXABLE_ROUTES);
const FEATURE_DEMO_ROUTE = /^\/feature\/[^/]+$/;
export const PUBLIC_REQUEST_PORTAL_ROUTE = /^\/r\/[^/]+$/;

export function isPublicRequestPortalPath(pathname: string): boolean {
  return PUBLIC_REQUEST_PORTAL_ROUTE.test(normalizeSeoPath(pathname));
}

export function normalizeSeoPath(pathname: string): string {
  const withLeadingSlash = pathname.startsWith("/") ? pathname : `/${pathname}`;
  const withoutDuplicateSlashes = withLeadingSlash.replace(/\/{2,}/g, "/");
  return withoutDuplicateSlashes === "/" ? "/" : withoutDuplicateSlashes.replace(/\/+$/, "");
}

export function redirectForPath(pathname: string): SeoRedirect | null {
  return REDIRECTS[normalizeSeoPath(pathname)] ?? null;
}

export function classifySeoPath(pathname: string): SeoPathKind {
  const path = normalizeSeoPath(pathname);

  if (INDEXABLE_ROUTES.has(path) || GENERATED_INDEXABLE_ROUTE_SET.has(path)) return "indexable";
  // Public request portals use the marketing SPA shell but must not be indexed.
  if (isPublicRequestPortalPath(path)) return "noindex";
  if (NOINDEX_ROUTES.has(path) || FEATURE_DEMO_ROUTE.test(path)) return "noindex";
  if (NOINDEX_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))) {
    return "noindex";
  }
  return "not-found";
}
import { GENERATED_INDEXABLE_ROUTES } from "../data/generatedIndexableRoutes";
