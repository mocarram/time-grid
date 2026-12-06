import { formatTimeInZone } from "@domain/timezone/format";
import { wallClockInZone } from "@domain/timezone/offset";

const sameDay = (
  a: { year: number; month: number; day: number },
  b: { year: number; month: number; day: number }
) => a.year === b.year && a.month === b.month && a.day === b.day;

/**
 * "3:00 – 4:00 PM", "11:00 PM – 1:00 AM (+1 day)" or "14:00 – 15:00": a
 * range in one zone, AM/PM said once when both ends share it.
 */
export function formatRange(
  start: number,
  end: number,
  zone: string,
  hour12: boolean
): string {
  const a = wallClockInZone(new Date(start), zone);
  const b = wallClockInZone(new Date(end), zone);
  const from = formatTimeInZone(new Date(start), zone, { hour12 });
  const to = formatTimeInZone(new Date(end), zone, { hour12 });
  const samePeriod = hour12 && sameDay(a, b) && a.hour < 12 === b.hour < 12;
  let s = `${samePeriod ? from.replace(/\s?[AP]M$/, "") : from} – ${to}`;
  // Ending exactly at midnight is still the same day for people.
  const endsAtMidnight =
    b.hour === 0 &&
    b.minute === 0 &&
    sameDay(a, wallClockInZone(new Date(end - 1), zone));
  if (!sameDay(a, b) && !endsAtMidnight) s += " (+1 day)";
  return s;
}

const DAY_FORMATS = new Map<string, Intl.DateTimeFormat>();

/** "Mon 7 Dec" in a zone. */
export function formatDay(ms: number, zone: string): string {
  let f = DAY_FORMATS.get(zone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-GB", {
      timeZone: zone,
      weekday: "short",
      day: "numeric",
      month: "short",
    });
    DAY_FORMATS.set(zone, f);
  }
  return f.format(new Date(ms));
}
