import { flushSync } from "react-dom";

/** Changes the theme as a circle that spreads from the pressed button. Without support, it just changes. */
export function revealTheme(button: HTMLElement, change: () => void) {
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return change();
  const box = button.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const root = document.documentElement;
  root.style.setProperty("--reveal-x", `${x}px`);
  root.style.setProperty("--reveal-y", `${y}px`);
  root.style.setProperty("--reveal-r", `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
  root.dataset.themeReveal = "";
  document.startViewTransition(() => flushSync(change)).finished.finally(() => delete root.dataset.themeReveal);
}
