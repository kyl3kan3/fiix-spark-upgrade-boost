import {
 LayoutDashboard, ClipboardList, ClipboardCheck, Bell,
 Package, Building, Calendar, Users, Building2, Settings, BarChart3, CreditCard, Inbox,
 Zap, KeyRound, ShieldCheck, BrainCircuit, HeartPulse, Wallet, FileStack, Gauge, Bot, Compass, Upload, Droplets, Boxes, ShoppingCart, Tags, ScanLine, Wrench, type LucideIcon,
} from "lucide-react";
import { TIER_FEATURES } from "@/hooks/useSubscription";

export type FeatureKey = keyof typeof TIER_FEATURES["starter"];

export type NavRole = "admin" | "manager" | "technician" | "viewer" | "super_admin";

export interface NavItem {
 label: string;
 href: string;
 icon: LucideIcon;
 code: string; // mono code shown in tooltips / palette
 group: string;
 feature?: FeatureKey; // if set, item is hidden unless plan includes feature
 /** Hidden for these roles (e.g. technician should not see billing). */
 hideForRoles?: NavRole[];
}

export const NAV_ITEMS: NavItem[] = [
 { label: "Home", href: "/dashboard", icon: LayoutDashboard, code: "DSH", group: "Main" },
 { label: "Request Inbox", href: "/requests", icon: Inbox, code: "REQ", group: "Main" },
 { label: "Due Today", href: "/checklists/due", icon: Bell, code: "DUE", group: "Main" },
 { label: "Work Orders", href: "/work-orders", icon: ClipboardList, code: "WO", group: "Main" },
 { label: "Check-Ups", href: "/inspections", icon: ClipboardCheck, code: "INS", group: "Main" },
 { label: "Calendar", href: "/calendar", icon: Calendar, code: "CAL", group: "Main" },
 { label: "PM Checklists", href: "/checklists", icon: ClipboardList, code: "PM", group: "Main" },
 { label: "Maintenance", href: "/maintenance", icon: Wrench, code: "MNT", group: "Main" },
 { label: "Scan", href: "/scan", icon: ScanLine, code: "SCN", group: "Main", feature: "mobile_pwa_offline" },
 { label: "Assets", href: "/assets", icon: Package, code: "AST", group: "Things" },
 { label: "Locations", href: "/locations", icon: Building, code: "LOC", group: "Things" },
 { label: "Team", href: "/team", icon: Users, code: "TM", group: "People" },
 { label: "Vendors", href: "/vendors", icon: Building2, code: "VEN", group: "People" },
 { label: "Predictive", href: "/predictive-maintenance", icon: BrainCircuit, code: "PDM", group: "More", feature: "predictive_maintenance" },
 { label: "Self-Healing", href: "/self-healing", icon: HeartPulse, code: "HEAL", group: "More", hideForRoles: ["technician"] },
 { label: "Costs", href: "/cost-tracking", icon: Wallet, code: "COST", group: "More" },
 { label: "Lubricants", href: "/lubricants", icon: Droplets, code: "LUB", group: "More", feature: "lubricant_tracking" },
 { label: "Parts", href: "/parts", icon: Boxes, code: "PRT", group: "More", feature: "parts_inventory" },
 { label: "Purchasing", href: "/purchasing", icon: ShoppingCart, code: "PO", group: "More", feature: "purchasing" },
 { label: "Failure codes", href: "/maintenance-codes", icon: Tags, code: "COD", group: "More", feature: "failure_downtime_codes" },
 { label: "Documents", href: "/onboarding/documents", icon: FileStack, code: "DOC", group: "More", hideForRoles: ["technician"] },
 { label: "Power Usage", href: "/power-usage", icon: Gauge, code: "PWR", group: "More" },
 { label: "Assistant", href: "/assistant", icon: Bot, code: "AI", group: "More" },
 { label: "Guided Setup", href: "/guided-setup", icon: Compass, code: "SETUP", group: "More", hideForRoles: ["technician"] },
 { label: "Building Viewer", href: "/building-viewer", icon: Building2, code: "BLD", group: "More" },
 { label: "Import Data", href: "/import", icon: Upload, code: "IMP", group: "More", hideForRoles: ["technician"] },
 { label: "Analytics", href: "/reports", icon: BarChart3, code: "RPT", group: "More", feature: "analytics" },
 { label: "Automations", href: "/automations", icon: Zap, code: "AUT", group: "More", feature: "automations" },
 { label: "API Keys", href: "/api-keys", icon: KeyRound, code: "API", group: "More", feature: "api" },
 { label: "SSO", href: "/sso", icon: ShieldCheck, code: "SSO", group: "More", feature: "sso" },
 { label: "Billing", href: "/billing", icon: CreditCard, code: "BIL", group: "More", hideForRoles: ["technician"] },
 { label: "Settings", href: "/settings", icon: Settings, code: "SET", group: "More" },
];

export const NAV_GROUPS = Array.from(new Set(NAV_ITEMS.map(i => i.group)));

type SubscriptionSnapshot = {
  is_active: boolean;
  tier: keyof typeof TIER_FEATURES;
} | null | undefined;

export function isNavItemVisible(
  item: NavItem,
  role: NavRole,
  subscription: SubscriptionSnapshot,
): boolean {
  if (item.hideForRoles?.includes(role)) return false;
  if (!item.feature) return true;
  if (!subscription?.is_active) return false;
  return TIER_FEATURES[subscription.tier]?.[item.feature] ?? false;
}

export function filterNavItems(role: NavRole, subscription: SubscriptionSnapshot): NavItem[] {
  return NAV_ITEMS.filter((item) => isNavItemVisible(item, role, subscription));
}

/** The one link that stands for this page: the closest match, so "/checklists/due" is not also "/checklists". */
export function currentNavHref(pathname: string, items: Pick<NavItem, "href">[]): string | undefined {
  return items
    .map((item) => item.href)
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];
}
