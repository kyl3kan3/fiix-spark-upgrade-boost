import React, { useLayoutEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChevronLeft, LogOut, Moon, Plus, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useUserProfile } from "@/hooks/useUserProfile";
import { useAuth } from "@/providers/AuthContext";
import { currentNavHref, filterNavItems, type NavRole } from "./navConfig";
import { useSubscription } from "@/hooks/useSubscription";
import BrandMark from "./BrandMark";
import { aliveNav } from "./alive-nav";
import { revealTheme } from "./revealTheme";
import "./alive-nav.css";
import "./rail.css";

interface IconRailProps {
 shut: boolean;
 onToggle: () => void;
}

const footButton =
 "flex-1 h-9 flex items-center justify-center gap-2 rounded-md text-xs font-medium text-sidebar-foreground hover:bg-sidebar-accent hover:text-white transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sidebar-ring";

const IconRail: React.FC<IconRailProps> = ({ shut, onToggle }) => {
 const navigate = useNavigate();
 const { pathname } = useLocation();
 const { profile } = useUserProfile();
 const { logout } = useAuth();
 const { theme, setTheme } = useTheme();
 const { data: sub } = useSubscription();
 const nav = useRef<HTMLElement>(null);
 const label = useRef<HTMLSpanElement>(null);
 useLayoutEffect(() => aliveNav(nav.current!, { label: label.current, memory: "rail" }), []);

 const initial =
 profile?.first_name?.charAt(0).toUpperCase() ||
 profile?.email?.charAt(0).toUpperCase() ||
 "U";

 const handleLogout = async () => {
 await logout();
 navigate("/auth");
 };

 // Filter items by tier feature
 const userRole = (profile?.role ?? "viewer") as NavRole;
 const visibleItems = filterNavItems(userRole, sub);
 const currentHref = currentNavHref(pathname, visibleItems);

 // Group items
 const grouped: Array<{ name: string; items: typeof visibleItems }> = [];
 visibleItems.forEach((item) => {
 const last = grouped[grouped.length - 1];
 if (!last || last.name !== item.group) {
 grouped.push({ name: item.group, items: [item] });
 } else {
 last.items.push(item);
 }
 });

 return (
 <>
 <aside className="rail hidden lg:block text-sidebar-foreground h-screen fixed left-0 top-0 z-40">
 <div id="rail-panel" data-rail-panel className="flex flex-col h-full overflow-hidden bg-sidebar border-r border-sidebar-border">
 <div className="px-4 pt-5 pb-4">
 <Link to="/dashboard" aria-label="MaintenEase home" className="block rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring">
 <BrandMark tone="onInk" tagline="Facility management" wordClassName="rail-word" />
 </Link>
 </div>

 {/* The one signal-yellow control in the app: start a work order. */}
 <div className="px-3 mb-4">
 <button
 onClick={() => navigate("/work-orders/new")}
 title={shut ? "New work order" : undefined}
 className="w-full flex items-center gap-2 h-10 px-3 overflow-hidden rounded-md bg-highlight text-highlight-foreground text-sm font-semibold transition-[filter,transform] duration-150 hover:brightness-95 active:scale-[0.96] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar"
 >
 <Plus className="h-4 w-4 shrink-0" strokeWidth={2.5} />
 <span className="rail-word flex-1 min-w-0 pr-6 text-center">New work order</span>
 </button>
 </div>

 <nav ref={nav} aria-label="Main" data-alive-nav="y" className="rail-nav flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-[11px] pb-4">
 <span data-alive="ghost" aria-hidden />
 <span data-alive="pill" aria-hidden />
 {grouped.map((group) => (
 <div key={group.name} className="mb-4 last:mb-0">
 <div className="rail-group px-3 mb-1 text-xs font-semibold text-sidebar-foreground/55"><span className="rail-word">{group.name}</span></div>
 {group.items.map((item) => {
 const Icon = item.icon;
 return (
 <Link
 key={item.href}
 to={item.href}
 data-tour={`nav-${item.href.replace(/^\//, "").replace(/\//g, "-")}`}
 aria-current={item.href === currentHref ? "page" : undefined}
 className="rail-link flex items-center gap-3 h-9 px-3 my-px rounded-md text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sidebar-ring"
 >
 <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={2} />
 <span data-alive-text className="rail-word">{item.label}</span>
 </Link>
 );
 })}
 </div>
 ))}
 </nav>

 <div className="border-t border-sidebar-border p-2 space-y-1">
 <button
 onClick={() => navigate("/profile")}
 aria-label="View profile"
 className="w-full flex items-center gap-3 p-2 rounded-md hover:bg-sidebar-accent transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sidebar-ring"
 >
 <Avatar className="h-8 w-8">
 <AvatarImage src={profile?.avatar_url || ""} alt={profile?.first_name || "User"} />
 <AvatarFallback className="bg-sidebar-accent text-white border border-sidebar-border font-semibold text-sm">
 {initial}
 </AvatarFallback>
 </Avatar>
 <div className="rail-word flex flex-col items-start leading-tight min-w-0 flex-1">
 <span className="text-sm font-semibold text-white truncate w-full text-left">
 {profile?.first_name || profile?.email?.split("@")[0] || "Welcome"}
 </span>
 <span className="text-xs text-sidebar-foreground/70 truncate w-full text-left">View profile</span>
 </div>
 </button>

 <div className="rail-pair flex gap-1">
 <button
 onClick={(event) => revealTheme(event.currentTarget, () => setTheme(theme === "dark" ? "light" : "dark"))}
 aria-label={theme === "dark" ? "Light" : "Dark"}
 title={shut ? (theme === "dark" ? "Light" : "Dark") : undefined}
 className={footButton}
 >
 {theme === "dark" ? <Sun className="h-4 w-4 shrink-0" /> : <Moon className="h-4 w-4 shrink-0" />}
 <span className="rail-word">{theme === "dark" ? "Light" : "Dark"}</span>
 </button>
 <button onClick={handleLogout} aria-label="Sign out" title={shut ? "Sign out" : undefined} className={footButton}>
 <LogOut className="h-4 w-4 shrink-0" />
 <span className="rail-word">Sign out</span>
 </button>
 </div>
 </div>
 </div>
 <button
 type="button"
 onClick={onToggle}
 aria-expanded={!shut}
 aria-controls="rail-panel"
 aria-label={shut ? "Open the sidebar" : "Close the sidebar"}
 className="rail-toggle absolute top-4 -right-3 flex h-6 w-6 items-center justify-center rounded-md border border-border bg-card text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
 >
 <ChevronLeft className="h-3.5 w-3.5" strokeWidth={2.5} />
 </button>
 </aside>
 <span ref={label} data-alive-label="" aria-hidden className="hidden lg:flex" />
 </>
 );
};

export default IconRail;
