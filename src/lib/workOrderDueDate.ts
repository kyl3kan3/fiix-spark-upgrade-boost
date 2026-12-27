// Bucketing many orders usually visits a single company at a time. Retain
// only its last formatter so switching zones cannot grow the cache.
let lastCalendar: { zone: string; formatter: Intl.DateTimeFormat } | undefined;

/** Calendar day (YYYY-MM-DD) for an instant in a given IANA timezone. */
export function calendarDayInTimezone(instant: string | Date, timeZone: string): string {
  try {
    if (!timeZone || !lastCalendar || lastCalendar.zone !== timeZone) {
      const formatter = new Intl.DateTimeFormat("en-CA", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      });
      lastCalendar = { zone: timeZone, formatter };
    }
    return lastCalendar.formatter.format(typeof instant === "string" ? new Date(instant) : instant);
  } catch {
    return new Date(instant).toISOString().slice(0, 10);
  }
}

export function isWorkOrderDueToday(
  dueIso: string,
  timeZone: string,
  now: Date = new Date(),
): boolean {
  return calendarDayInTimezone(dueIso, timeZone) === calendarDayInTimezone(now, timeZone);
}

export function isWorkOrderOverdue(
  dueIso: string,
  timeZone: string,
  now: Date = new Date(),
): boolean {
  const dueDay = calendarDayInTimezone(dueIso, timeZone);
  const today = calendarDayInTimezone(now, timeZone);
  return dueDay < today;
}

/** Store a date-only due (YYYY-MM-DD) as noon in the company timezone (timestamptz ISO). */
export function workOrderDueInstantFromDateInput(dateOnly: string, timeZone: string): string {
  const trimmed = dateOnly.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return new Date(trimmed).toISOString();
  }
  const utcNoon = new Date(`${trimmed}T12:00:00.000Z`);
  const fallback = utcNoon.toISOString();
  if (fallback.slice(0, 10) !== trimmed) return fallback;
  const target = utcNoon.getTime();
  const formatter = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "longOffset" });
  const offsetAt = (instant: number): number | null => {
    const label = formatter.formatToParts(instant).find((part) => part.type === "timeZoneName")?.value;
    if (label === "GMT") return 0;
    const match = /^GMT([+-])(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(label ?? "");
    if (!match) return null;
    const [, sign, hours, minutes, seconds = "0"] = match;
    return (sign === "-" ? -1 : 1) *
      (Number(hours) * 3_600_000 + Number(minutes) * 60_000 + Number(seconds) * 1_000);
  };

  // Sample both sides of a possible clock change, then validate that the
  // proposed instant really uses that offset. Prefer the earlier repeated noon.
  const oneDay = 86_400_000;
  const offsets = new Set([offsetAt(target - oneDay), offsetAt(target), offsetAt(target + oneDay)]);
  let earliest = Infinity;
  for (const offset of offsets) {
    if (offset === null) continue;
    const candidate = target - offset;
    if (offsetAt(candidate) === offset) earliest = Math.min(earliest, candidate);
  }
  return Number.isFinite(earliest) ? new Date(earliest).toISOString() : fallback;
}

/** Date input value (YYYY-MM-DD) for an existing due timestamp in company TZ. */
export function workOrderDueDateInputValue(dueIso: string, timeZone: string): string {
  return calendarDayInTimezone(dueIso, timeZone);
}

export function formatWorkOrderDueLabel(dueIso: string, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      timeZone,
      month: "short",
      day: "numeric",
    }).format(new Date(dueIso));
  } catch {
    return dueIso;
  }
}
