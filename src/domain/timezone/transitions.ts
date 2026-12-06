// When a zone's UTC offset changes (DST starts or ends, or a country moves its
// clocks). Built on offsetMinutesAt, so it follows whatever rules the runtime's
// timezone data has.

import { formatDateInZone, formatDayInZone } from "./format";
import { offsetMinutesAt } from "./offset";

export interface OffsetTransition {
  /** First instant (to the minute) with the new offset. */
  at: Date;
  /** Offset in minutes east of UTC before and after. */
  before: number;
  after: number;
}

const MINUTE = 60_000;
const DAY = 86_400_000;
const yearCache = new Map<string, OffsetTransition[]>();

/**
 * Every offset change of `zone` during UTC calendar year `year`. Samples once a
 * day, then binary-searches each change to the minute. Cached per zone and
 * year: about 365 Intl calls the first time, none after.
 */
export function offsetTransitionsInYear(zone: string, year: number): OffsetTransition[] {
  const key = `${zone}|${year}`;
  const cached = yearCache.get(key);
  if (cached) return cached;

  const out: OffsetTransition[] = [];
  const end = Date.UTC(year + 1, 0, 1);
  let t = Date.UTC(year, 0, 1);
  let prev = offsetMinutesAt(zone, new Date(t));
  while (t < end) {
    const next = Math.min(t + DAY, end);
    const off = offsetMinutesAt(zone, new Date(next));
    if (off !== prev) {
      let lo = t;
      let hi = next;
      while (hi - lo > MINUTE) {
        const mid = lo + Math.max(MINUTE, Math.floor((hi - lo) / 2 / MINUTE) * MINUTE);
        if (offsetMinutesAt(zone, new Date(mid)) === prev) lo = mid;
        else hi = mid;
      }
      out.push({ at: new Date(hi), before: prev, after: off });
      prev = off;
    }
    t = next;
  }
  yearCache.set(key, out);
  return out;
}

/** The next offset change after `instant`, if it falls within `withinDays`. */
export function nextOffsetChange(
  zone: string,
  instant: Date,
  withinDays = 7,
): OffsetTransition | null {
  const from = instant.getTime();
  const until = from + withinDays * DAY;
  const year = instant.getUTCFullYear();
  const candidates = [...offsetTransitionsInYear(zone, year), ...offsetTransitionsInYear(zone, year + 1)];
  return candidates.find((c) => c.at.getTime() > from && c.at.getTime() <= until) ?? null;
}

function amount(minutes: number): string {
  const m = Math.abs(minutes);
  const h = Math.floor(m / 60);
  const rest = m % 60;
  const parts = [];
  if (h) parts.push(`${h} hour${h === 1 ? "" : "s"}`);
  if (rest) parts.push(`${rest} minute${rest === 1 ? "" : "s"}`);
  return parts.join(" ");
}

/** "Clocks go back Sun" for a pill, and the full sentence for screen readers. */
export function describeOffsetChange(change: OffsetTransition, zone: string): { short: string; long: string } {
  const direction = change.after < change.before ? "back" : "forward";
  const day = formatDayInZone(change.at, zone);
  return {
    short: `Clocks go ${direction} ${day.slice(0, 3)}`,
    long: `Clocks go ${direction} ${amount(change.after - change.before)} on ${day} ${formatDateInZone(change.at, zone)}`,
  };
}
