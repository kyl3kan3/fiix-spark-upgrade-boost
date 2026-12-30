/**
 * alive-nav: the menu moves with you.
 *
 * One pill marks the current link. It leaves the moment a link is pressed, front
 * edge first, so it stretches on the way and closes up when it lands. On a closed
 * rail the icons swell under the pointer and a single label follows along.
 *
 * This file only measures. Every look lives in alive-nav.css.
 */
const REACH = 88; // how far, in px, the swell spreads from the pointer
const GIVE_UP = 8000; // a press that never became a page change lets go of the pill
let slid = -Infinity; // when a finger sliding along the closed rail last opened a link

type Edges = [start: number, end: number];
type Left = { edges: Edges; scroll: number; pointer: number | null; at: number };
/** Every page draws its own shell, so a menu picks up exactly where the last one was. */
const left = new Map<string, Left>();
type Options = {
  /** What the pill can sit behind. Anything inside [data-alive-skip] is left out. */
  items?: string;
  current?: string;
  /** The floating name shown beside a closed rail. */
  label?: HTMLElement | null;
  /** Menus with the same name hand the pill and the scroll position from one page to the next. */
  memory?: string;
};

export function aliveNav(root: HTMLElement, { items = "a[href], button", current = '[aria-current]:not([aria-current="false"])', label = null, memory }: Options = {}) {
  // Only decoration: a browser without this keeps the menu it had.
  if (!("ResizeObserver" in window)) return () => {};
  const across = root.dataset.aliveNav === "x";
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const part = (name: string) => root.querySelector<HTMLElement>(`:scope > [data-alive="${name}"]`)!;
  const pill = part("pill");
  const ghost = part("ghost");
  const all = () => [...root.querySelectorAll<HTMLElement>(items)].filter((el) => !el.closest("[data-alive-skip]"));
  const itemFrom = (target: EventTarget | null) => {
    const el = target instanceof Element ? target.closest<HTMLElement>(items) : null;
    return el && root.contains(el) && !el.closest("[data-alive-skip]") ? el : null;
  };

  // Offsets ignore transforms, so the swell never moves the pill.
  const edges = (el: HTMLElement): Edges => {
    let start = 0;
    for (let n: HTMLElement | null = el; n && n !== root; n = n.offsetParent as HTMLElement | null) start += across ? n.offsetLeft : n.offsetTop;
    return [start, start + (across ? el.offsetWidth : el.offsetHeight)];
  };
  const place = (el: HTMLElement, [start, end]: Edges, still: boolean) => {
    const was = parseFloat(el.style.getPropertyValue("--alive-start")) || 0;
    if (start === was && end === parseFloat(el.style.getPropertyValue("--alive-end"))) return false;
    if (still) el.dataset.still = "";
    el.toggleAttribute("data-back", start < was);
    el.style.setProperty("--alive-start", `${start}px`);
    el.style.setProperty("--alive-end", `${end}px`);
    if (still) {
      void el.offsetWidth;
      delete el.dataset.still;
    }
    return true;
  };

  let on: HTMLElement | null = null; // the link the pill sits behind
  let settled: HTMLElement | null = null; // the link the page itself says is current
  let pressed = 0;
  let landing = 0;
  const go = (el: HTMLElement | null, still = false) => {
    const box = el && edges(el);
    if (!box || box[1] <= box[0]) {
      pill.dataset.hidden = "";
      on = null;
      return;
    }
    const slides = !still && !!on && el !== on;
    if (on) room.unobserve(on);
    room.observe(el!);
    const moved = place(pill, box, !slides);
    delete pill.dataset.hidden;
    // A row wider than the screen keeps the chosen link in view.
    if (across && root.scrollWidth > root.clientWidth) root.scrollTo({ left: (box[0] + box[1] - root.clientWidth) / 2, behavior: slides && !calm.matches ? "smooth" : "instant" });
    if (slides && moved) {
      pill.dataset.moving = "";
      clearTimeout(landing);
      landing = window.setTimeout(() => delete pill.dataset.moving, 260);
    }
    on = el;
  };
  const release = () => {
    clearTimeout(pressed);
    pressed = 0;
    delete root.dataset.alivePressed;
    root.querySelectorAll<HTMLElement>("[data-alive-on]").forEach((el) => delete el.dataset.aliveOn);
  };
  const sync = (still = false) => {
    release();
    settled = root.querySelector<HTMLElement>(current);
    go(settled, still);
  };

  let over: HTMLElement | null = null;
  const hover = (el: HTMLElement | null) => {
    if (el === over) return;
    const fresh = !over;
    over = el;
    ghost.toggleAttribute("data-shown", !!el && el !== on);
    if (el) place(ghost, edges(el), fresh);
  };

  const panel = root.closest<HTMLElement>("[data-rail-panel]");
  // Width as well as state: on a phone the same panel is a full menu.
  const railShut = () => !!panel?.closest('[data-rail="shut"]') && panel.offsetWidth < 120;
  let named: HTMLElement | null = null;
  const name = (el: HTMLElement | null) => {
    if (!label || el === named) return;
    const fresh = !named;
    named = el;
    label.toggleAttribute("data-shown", !!el);
    if (!el) return;
    const count = el.querySelector("[data-alive-count]")?.textContent?.trim();
    label.replaceChildren((el.querySelector("[data-alive-text]") ?? el).textContent?.trim() ?? "");
    if (count) label.append(Object.assign(document.createElement("b"), { textContent: count }));
    const box = el.getBoundingClientRect();
    const rail = (panel ?? el).getBoundingClientRect();
    if (fresh) label.dataset.still = "";
    label.style.setProperty("--alive-x", `${rail.right}px`);
    label.style.setProperty("--alive-y", `${box.top + box.height / 2}px`);
    if (fresh) {
      void label.offsetWidth;
      delete label.dataset.still;
    }
  };

  let frame = 0;
  let pointer: number | null = null;
  const swell = () => {
    frame = 0;
    const list = all().map((el) => {
      const { top, height } = el.getBoundingClientRect();
      return { el, away: pointer === null ? Infinity : Math.abs(pointer - top - height / 2) };
    });
    for (const { el, away } of list) el.style.setProperty("--alive-swell", away < REACH ? ((Math.cos((away / REACH) * Math.PI) + 1) / 2).toFixed(3) : "0");
    name(pointer === null ? null : list.reduce((near, item) => (item.away < near.away ? item : near)).el);
  };
  const track = (y: number | null) => {
    pointer = y;
    frame ||= requestAnimationFrame(swell);
  };
  const rest = () => {
    if (pointer !== null) track(null);
    hover(null);
  };

  let finger: HTMLElement | null = null; // a finger sliding along the closed rail
  const listen = new AbortController();
  const listenFor = <K extends keyof HTMLElementEventMap>(type: K, fn: (event: HTMLElementEventMap[K]) => void) =>
    root.addEventListener(type, fn, { passive: true, signal: listen.signal });

  listenFor("pointerover", (e) => { if (e.pointerType !== "touch") hover(itemFrom(e.target)); });
  listenFor("pointermove", (e) => { if ((e.pointerType !== "touch" || finger) && railShut()) track(e.clientY); });
  listenFor("pointerleave", rest);
  listenFor("pointerdown", (e) => {
    slid = -Infinity;
    if (e.pointerType !== "touch" || !root.hasAttribute("data-alive-slide")) return;
    finger = itemFrom(e.target);
    track(e.clientY);
  });
  listenFor("pointerup", () => {
    const [from, to] = [finger, named];
    finger = null;
    if (!from) return;
    rest();
    if (!to || to === from) return;
    to.click();
    slid = performance.now();
  });
  // The browser may still count a very short slide as a tap on the link where it began.
  root.addEventListener("click", (e) => {
    if (!e.isTrusted || performance.now() - slid > 500) return;
    e.preventDefault();
    e.stopPropagation();
  }, { capture: true, signal: listen.signal });
  listenFor("pointercancel", () => { finger = null; rest(); });
  listenFor("focusin", (e) => {
    const el = itemFrom(e.target);
    if (!el?.matches(":focus-visible")) return;
    hover(el);
    if (railShut()) name(el);
  });
  listenFor("focusout", () => { hover(null); name(null); });
  listenFor("scroll", () => name(null));
  // The page can take a moment to arrive. The pill does not wait for it.
  listenFor("click", (e) => {
    const el = itemFrom(e.target);
    if (!el || el === on || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    release();
    root.dataset.alivePressed = "";
    el.dataset.aliveOn = "";
    go(el);
    hover(null);
    pressed = window.setTimeout(sync, GIVE_UP);
  });

  const marks = new MutationObserver(() => {
    const now = root.querySelector(current);
    if (pressed ? now !== settled : now !== on) sync();
    else if (on) place(pill, edges(on), true); // links arrived above it
  });
  marks.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-current"] });
  // Closing the rail, opening the phone menu or a late font changes the room, not the choice.
  const room = new ResizeObserver(() => {
    // With nothing to scroll, a finger can slide along the closed rail.
    root.toggleAttribute("data-alive-slide", railShut() && root.scrollHeight <= root.clientHeight + 1);
    if (on) place(pill, edges(on), !("moving" in pill.dataset));
    else sync(true);
  });
  room.observe(root);

  root.dataset.aliveReady = "";
  const before = memory ? left.get(memory) : undefined;
  if (before && performance.now() - before.at < 1000) {
    root.scrollTop = before.scroll;
    place(pill, before.edges, true);
    on = pill; // part way between two links, so it finishes the trip
    sync();
    if (before.pointer !== null && railShut()) {
      pointer = before.pointer;
      swell();
    }
  } else sync(true);
  return () => {
    if (memory && root.isConnected) {
      const now = getComputedStyle(pill);
      const edge = (name: string) => parseFloat(now.getPropertyValue(`--alive-${name}`)) || 0;
      left.set(memory, { edges: [edge("start"), edge("end")], scroll: root.scrollTop, pointer, at: performance.now() });
    }
    listen.abort();
    marks.disconnect();
    room.disconnect();
    clearTimeout(pressed);
    clearTimeout(landing);
    cancelAnimationFrame(frame);
    name(null);
    delete root.dataset.aliveReady;
  };
}
