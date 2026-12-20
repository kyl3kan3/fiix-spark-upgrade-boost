import { hasWindowLoadCompleted, scheduleIdleTask } from "@/lib/deferAuthBootstrap";
import { trackMarketingGtagEvent } from "@/lib/gtag";
import { classifySeoPath, normalizeSeoPath } from "@/lib/seoRouting";
import type { MarketingPageEventInsert } from "@/services/analyticsEventsService";

const SAFE_MARKETING_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Accept every normalized public-page slug instead of silently dropping new SEO pages. */
export const isTrackedMarketingSlug = (slug: string) =>
 SAFE_MARKETING_SLUG.test(slug) && slug.length <= 120;

export const marketingPageSlugFromPath = (pathname: string): string => {
 const normalized = pathname.split("?")[0].replace(/\/+$/, "");
 if (!normalized) return "home";
 const lastSegment = normalized.split("/").filter(Boolean).at(-1) ?? "home";
 return lastSegment.toLowerCase().replace(/\.(?:html|md)$/i, "").replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "") || "home";
};

export type SignupAttribution = {
 sourcePageSlug: string;
 sourcePath: string;
 ctaLocation: string;
 capturedAt: string;
 campaign: Record<string, string | null>;
};

const SIGNUP_ATTRIBUTION_KEY = "maintenease_signup_attribution";

export const storeSignupAttribution = (attribution: Omit<SignupAttribution, "capturedAt" | "campaign">) => {
 if (typeof window === "undefined") return;
 try {
  const value: SignupAttribution = {
   ...attribution,
   capturedAt: new Date().toISOString(),
   campaign: getAttributionMetadata(),
  };
  window.sessionStorage.setItem(SIGNUP_ATTRIBUTION_KEY, JSON.stringify(value));
 } catch {
  // Storage restrictions must never block navigation to sign-up.
 }
};

export const readSignupAttribution = (): SignupAttribution | null => {
 if (typeof window === "undefined") return null;
 try {
  const raw = window.sessionStorage.getItem(SIGNUP_ATTRIBUTION_KEY);
  if (!raw) return null;
  const value = JSON.parse(raw) as Partial<SignupAttribution>;
  if (
   !value.sourcePageSlug ||
   !isTrackedMarketingSlug(value.sourcePageSlug) ||
   typeof value.sourcePath !== "string" ||
   typeof value.ctaLocation !== "string"
  ) return null;
  return {
   sourcePageSlug: value.sourcePageSlug,
   sourcePath: value.sourcePath.slice(0, 500),
   ctaLocation: value.ctaLocation.slice(0, 120),
   capturedAt: typeof value.capturedAt === "string" ? value.capturedAt : "",
   campaign: value.campaign && typeof value.campaign === "object" ? value.campaign : {},
  };
 } catch {
  return null;
 }
};

export const clearSignupAttribution = () => {
 if (typeof window === "undefined") return;
 try {
  window.sessionStorage.removeItem(SIGNUP_ATTRIBUTION_KEY);
 } catch {
  // Ignore unavailable storage.
 }
};

const seenDedupeKeys = new Set<string>();

export type DedupeStrategy = "session" | "day" | "none";

/** Configurable dedupe strategy for page_view events. Override via `setPageViewDedupeStrategy`. */
let pageViewDedupeStrategy: DedupeStrategy = "session";

export const setPageViewDedupeStrategy = (strategy: DedupeStrategy) => {
 pageViewDedupeStrategy = strategy;
};

export const getPageViewDedupeStrategy = (): DedupeStrategy => pageViewDedupeStrategy;

const DAY_STORAGE_PREFIX = "mkt_pv_day:";

const todayKey = () => {
 const d = new Date();
 return `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}-${d.getUTCDate()}`;
};

/** Build a dedupe key for page_view based on the current strategy. Returns null when no dedupe. */
export const buildPageViewDedupeKey = (pageSlug: string): string | null => {
 if (pageViewDedupeStrategy === "none") return null;
 if (pageViewDedupeStrategy === "day") return `page_view:${pageSlug}:day:${todayKey()}`;
 return `page_view:${pageSlug}:session`;
};

/** Check + record a dedupe key, honouring per-day persistence via localStorage. */
const shouldSkipForDedupe = (dedupeKey: string): boolean => {
 if (dedupeKey.includes(":day:")) {
 try {
 const storageKey = `${DAY_STORAGE_PREFIX}${dedupeKey}`;
 if (typeof localStorage !== "undefined" && localStorage.getItem(storageKey)) return true;
 localStorage?.setItem(storageKey, "1");
 return false;
 } catch {
 // Fall through to in-memory dedupe if storage is unavailable.
 }
 }
 if (seenDedupeKeys.has(dedupeKey)) return true;
 seenDedupeKeys.add(dedupeKey);
 return false;
};

interface TrackOptions {
 eventType: string;
 pageSlug: string;
 metadata?: Record<string, unknown>;
 /** When true, only fire once per page-view key for the lifetime of the tab. */
 dedupeKey?: string;
}

const pendingMarketingEventInserts: MarketingPageEventInsert[] = [];
let deferredFlushScheduled = false;
let cancelDeferredFlush: (() => void) | undefined;
let pendingFlushHooksInstalled = false;
let onPageHideFlush: (() => void) | undefined;
let onVisibilityHiddenFlush: (() => void) | undefined;
let marketingPageEventInserterForTests: ((event: MarketingPageEventInsert) => Promise<void>) | null =
 null;

/** Snapshot page context at event time (used by tests and deferred inserts). */
export const buildMarketingPageEventRecord = ({
 eventType,
 pageSlug,
 metadata,
}: Pick<TrackOptions, "eventType" | "pageSlug" | "metadata">): MarketingPageEventInsert => ({
 event_type: eventType,
 page_slug: pageSlug,
 page_url: window.location.href.slice(0, 2048),
 referrer: document.referrer ? document.referrer.slice(0, 2048) : null,
 user_agent: navigator.userAgent ? navigator.userAgent.slice(0, 1024) : null,
 metadata: metadata ?? {},
});

async function resolveMarketingPageEventInserter(): Promise<
 (event: MarketingPageEventInsert) => Promise<void>
> {
 if (marketingPageEventInserterForTests) return marketingPageEventInserterForTests;
 const { insertMarketingPageEvent } = await import("@/services/analyticsEventsService");
 return insertMarketingPageEvent;
}

async function insertMarketingPageEventRecord(record: MarketingPageEventInsert): Promise<void> {
 try {
  const insert = await resolveMarketingPageEventInserter();
  await insert(record);
 } catch {
  // Never let analytics failures surface to the user.
 }
}

async function flushPendingMarketingEventInserts(bestEffort = false): Promise<void> {
 if (pendingMarketingEventInserts.length === 0) return;
 cancelDeferredFlush?.();
 cancelDeferredFlush = undefined;
 deferredFlushScheduled = false;

 const batch = pendingMarketingEventInserts.splice(0, pendingMarketingEventInserts.length);
 try {
  const insert = await resolveMarketingPageEventInserter();
  for (const record of batch) {
   try {
    await insert(record);
   } catch {
    if (!bestEffort) {
     // Never let analytics failures surface to the user.
    }
   }
  }
 } catch {
  // Dynamic import failure — swallow for analytics.
 }
}

function uninstallPendingMarketingEventFlushHooks(): void {
 if (!pendingFlushHooksInstalled || typeof window === "undefined") return;
 if (onPageHideFlush) {
  window.removeEventListener("pagehide", onPageHideFlush);
  onPageHideFlush = undefined;
 }
 if (onVisibilityHiddenFlush) {
  document.removeEventListener("visibilitychange", onVisibilityHiddenFlush);
  onVisibilityHiddenFlush = undefined;
 }
 pendingFlushHooksInstalled = false;
}

function installPendingMarketingEventFlushHooks(): void {
 if (pendingFlushHooksInstalled || typeof window === "undefined") return;
 pendingFlushHooksInstalled = true;

 const flushBestEffortOnHide = () => {
  // Keep Supabase off the critical path until after window `load` (same as idle flush).
  if (!hasWindowLoadCompleted()) return;
  void flushPendingMarketingEventInserts(true);
 };

 onPageHideFlush = flushBestEffortOnHide;
 onVisibilityHiddenFlush = () => {
  if (document.visibilityState === "hidden") flushBestEffortOnHide();
 };

 window.addEventListener("pagehide", onPageHideFlush);
 document.addEventListener("visibilitychange", onVisibilityHiddenFlush);
}

function enqueueDeferredMarketingPageEventInsert(record: MarketingPageEventInsert): void {
 pendingMarketingEventInserts.push(record);
 installPendingMarketingEventFlushHooks();

 if (deferredFlushScheduled) return;
 deferredFlushScheduled = true;
 cancelDeferredFlush = scheduleIdleTask(() => {
  void flushPendingMarketingEventInserts();
 });
}

/** Reset deferred flush queue state (tests only). */
export function resetDeferredMarketingEventQueueForTests(): void {
 cancelDeferredFlush?.();
 cancelDeferredFlush = undefined;
 deferredFlushScheduled = false;
 pendingMarketingEventInserts.length = 0;
 marketingPageEventInserterForTests = null;
 uninstallPendingMarketingEventFlushHooks();
}

/** Override the deferred inserter (tests only). */
export function setMarketingPageEventInserterForTests(
 inserter: ((event: MarketingPageEventInsert) => Promise<void>) | null,
): void {
 marketingPageEventInserterForTests = inserter;
}

/** Peek pending deferred inserts (tests only). */
export function getPendingMarketingEventInsertsForTests(): readonly MarketingPageEventInsert[] {
 return pendingMarketingEventInserts;
}

export async function trackMarketingEvent({
 eventType,
 pageSlug,
 metadata,
 dedupeKey,
}: TrackOptions): Promise<void> {
 if (typeof window === "undefined") return;
 if (!isTrackedMarketingSlug(pageSlug) || eventType.length < 1 || eventType.length > 60) return;

 if (dedupeKey) {
 if (shouldSkipForDedupe(dedupeKey)) return;
 }

 // Forward to any Plausible-compatible script if one is loaded.
 const plausible = (window as unknown as { plausible?: (event: string, opts?: Record<string, unknown>) => void }).plausible;
 if (typeof plausible === "function") {
 try {
 plausible(eventType, { props: { page_slug: pageSlug, ...(metadata ?? {}) } });
 } catch {
 // Swallow — analytics must never break the page.
 }
 }

 // Forward non-page_view marketing funnel and lead events to GA4.
 trackMarketingGtagEvent({ eventType, pageSlug, metadata });

 const record = buildMarketingPageEventRecord({ eventType, pageSlug, metadata });

 const isIndexableMarketing =
  classifySeoPath(normalizeSeoPath(window.location.pathname)) === "indexable";
 if (isIndexableMarketing) {
  enqueueDeferredMarketingPageEventInsert(record);
  return;
 }

 await insertMarketingPageEventRecord(record);
}

/** Extract UTM params + referrer from the current window for lead attribution. */
export const getAttributionMetadata = (): Record<string, string | null> => {
 if (typeof window === "undefined") return {};
 const params = new URLSearchParams(window.location.search);
 const utmKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const;
 const out: Record<string, string | null> = {};
 for (const k of utmKeys) {
 const v = params.get(k);
 if (v) out[k] = v.slice(0, 200);
 }
 out.referrer = typeof document !== "undefined" && document.referrer ? document.referrer.slice(0, 500) : null;
 out.landing_path = window.location.pathname + window.location.search;
 return out;
};
