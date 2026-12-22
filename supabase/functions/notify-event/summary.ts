export interface SummaryWorkOrder {
  id: string;
  title: string;
  due_date: string;
}

export interface SummaryUpdate {
  title: string;
  event_type: string | null;
  reference_id: string | null;
}

export interface SummaryItem {
  title: string;
  detail?: string;
  path?: string;
}

export interface Summary {
  subject: string;
  /** The first few items as one sentence, for the in-app copy. */
  text: string;
  overdue: SummaryItem[];
  dueToday: SummaryItem[];
  updates: SummaryItem[];
}

const DEFAULT_TIME_ZONE = "America/Chicago";

/** Falls back to UTC, the stored default, when a company's time zone is missing or unknown. */
export function companyTimeZone(value: string | null | undefined): string {
  try {
    return new Intl.DateTimeFormat("en-US", { timeZone: value || "UTC" }).resolvedOptions().timeZone;
  } catch {
    return "UTC";
  }
}

function localParts(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
    weekday: "short",
  }).formatToParts(date);
  return Object.fromEntries(parts.map(({ type, value }) => [type, value]));
}

/** The calendar day in a time zone, as YYYY-MM-DD so days can be compared as text. */
export function localDay(date: Date, timeZone: string): string {
  const { year, month, day } = localParts(date, timeZone);
  return `${year}-${month}-${day}`;
}

/**
 * True from 7 to 10 in the morning, company time. Each person is written to once, so the extra
 * hours only matter when an earlier attempt failed. Companies that never chose a time zone are
 * stored as UTC and get theirs on US Central time.
 */
export function isSummaryTime(now: Date, timeZone: string): boolean {
  const { hour } = localParts(now, timeZone === "UTC" ? DEFAULT_TIME_ZONE : timeZone);
  return Number(hour) >= 7 && Number(hour) < 10;
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

function pathFor({ event_type, reference_id }: SummaryUpdate): string | undefined {
  if (event_type?.startsWith("wo_") && reference_id) return `/work-orders/${reference_id}`;
  if (event_type?.endsWith("public_request")) return "/requests";
  if (event_type === "report_shared") return "/reports";
  return undefined;
}

/**
 * Builds one person's summary, or returns null when there is nothing worth an email.
 *
 * The same overdue list every morning teaches people to ignore it, so a summary needs something
 * new: work that is due today or just became overdue, or an update. Mondays repeat whatever is
 * still overdue.
 */
export function buildSummary(input: {
  now: Date;
  timeZone: string;
  workOrders: SummaryWorkOrder[];
  updates: SummaryUpdate[];
  lastSummaryAt: Date | null;
}): Summary | null {
  const { now, timeZone, lastSummaryAt } = input;
  const today = localDay(now, timeZone);
  const lastDay = lastSummaryAt ? localDay(lastSummaryAt, timeZone) : "";
  const dated = input.workOrders
    .map((workOrder) => ({ ...workOrder, due: new Date(workOrder.due_date) }))
    .map((workOrder) => ({ ...workOrder, day: localDay(workOrder.due, timeZone) }))
    .sort((a, b) => a.due.getTime() - b.due.getTime());
  const late = dated.filter(({ day }) => day < today);
  const dueNow = dated.filter(({ day }) => day === today);

  const newlyLate = late.some(({ day }) => day >= lastDay);
  const monday = localParts(now, timeZone).weekday === "Mon";
  if (!dueNow.length && !input.updates.length && !newlyLate && !(monday && late.length)) return null;

  const date = new Intl.DateTimeFormat("en-US", { timeZone, month: "short", day: "numeric" });
  const overdue = late.map(({ id, title, due }) => ({ title, detail: `Due ${date.format(due)}`, path: `/work-orders/${id}` }));
  const dueToday = dueNow.map(({ id, title }) => ({ title, path: `/work-orders/${id}` }));
  const updates = input.updates.map((update) => ({ title: update.title, path: pathFor(update) }));

  const counts = [
    overdue.length && `${overdue.length} overdue`,
    dueToday.length && `${dueToday.length} due today`,
    updates.length && plural(updates.length, "update"),
  ].filter(Boolean).join(", ");

  const titles = [...dueToday, ...overdue, ...updates].map(({ title }) => title);
  const more = titles.length > 3 ? ` and ${titles.length - 3} more` : "";

  return {
    subject: `Your work orders: ${counts}`,
    text: `${titles.slice(0, 3).join(", ")}${more}.`,
    overdue,
    dueToday,
    updates,
  };
}
