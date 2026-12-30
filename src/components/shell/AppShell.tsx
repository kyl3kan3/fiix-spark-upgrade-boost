import React, { useEffect, useState } from "react";
import IconRail from "./IconRail";
import TopBar from "./TopBar";
import CommandPalette from "./CommandPalette";
import MobileBottomNav from "./MobileBottomNav";
import DashboardNotifications from "@/components/dashboard/DashboardNotifications";
import { getUserNotifications } from "@/services/notifications";
import DailyDuePrompt from "@/components/checklists/DailyDuePrompt";
import { TrialBanner } from "@/components/billing/TrialBanner";
import { ProfileSetupHint } from "@/components/profile/ProfileSetupHint";
import { AppDocumentTitle } from "@/components/shell/AppDocumentTitle";

interface AppShellProps {
 children: React.ReactNode;
}

const RAIL_KEY = "rail";
const readRailShut = () => {
 try {
 return localStorage.getItem(RAIL_KEY) === "shut";
 } catch {
 return false;
 }
};

const AppShell: React.FC<AppShellProps> = ({ children }) => {
 const [unreadCount, setUnreadCount] = useState(0);
 const [paletteOpen, setPaletteOpen] = useState(false);
 const [notificationsOpen, setNotificationsOpen] = useState(false);
 const [railShut, setRailShut] = useState(readRailShut);
 const toggleRail = () => {
 try {
 localStorage.setItem(RAIL_KEY, railShut ? "open" : "shut");
 } catch {
 // Private browsing: the rail still folds, it just isn't remembered.
 }
 setRailShut(!railShut);
 };

 useEffect(() => {
 (async () => {
 try {
 const notifications = await getUserNotifications();
 setUnreadCount(notifications.filter((n) => !n.read).length);
 } catch (e) {
 console.error("notifications fetch failed", e);
 }
 })();
 }, []);

 // ⌘K / Ctrl+K
 useEffect(() => {
 const onKey = (e: KeyboardEvent) => {
 if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
 e.preventDefault();
 setPaletteOpen((o) => !o);
 }
 };
 window.addEventListener("keydown", onKey);
 return () => window.removeEventListener("keydown", onKey);
 }, []);

 return (
 <div data-rail={railShut ? "shut" : "open"} className="flex min-h-screen w-full bg-background text-foreground">
 <AppDocumentTitle />
 <IconRail shut={railShut} onToggle={toggleRail} />

 <div className="beside-rail flex flex-col flex-1 min-w-0 relative pl-[var(--rail)]">
 <TopBar
 unreadCount={unreadCount}
 onToggleNotifications={() => setNotificationsOpen((o) => !o)}
 onOpenPalette={() => setPaletteOpen(true)}
 />

 <main className="flex-1 w-full min-w-0 overflow-x-hidden pt-14 pb-24 lg:pb-0">
 <TrialBanner />
 <ProfileSetupHint />
 {children}
 </main>

 <DashboardNotifications
 isOpen={notificationsOpen}
 setIsOpen={setNotificationsOpen}
 onNotificationCountChange={setUnreadCount}
 />
 </div>

 <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
 <MobileBottomNav onOpenMenu={() => setPaletteOpen(true)} />
 <DailyDuePrompt />
 </div>
 );
};

export default AppShell;
