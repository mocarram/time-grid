// How one zone relates to another at an instant: offset difference and
// calendar day. Always computed at the instant, never from stored offsets.

import { offsetMinutesAt, wallClockInZone } from "./offset";

/** Minutes that `zone` is ahead of `reference` at `instant` (negative = behind). */
export function offsetDifferenceMinutes(zone: string, reference: string, instant: Date): number {
  return offsetMinutesAt(zone, instant) - offsetMinutesAt(reference, instant);
}

/** Pill text: "+5h", "−5h 30m", "Same time". Uses a real minus sign. */
export function formatOffsetDifference(minutes: number): string {
  if (minutes === 0) return "Same time";
  const sign = minutes > 0 ? "+" : "−";
  const m = Math.abs(minutes);
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${sign}${h}h ${rest}m` : `${sign}${h}h`;
}

/** Screen-reader text: "5 hours 30 minutes ahead of Dhaka". */
export function describeOffsetDifference(minutes: number, referenceName: string): string {
  if (minutes === 0) return `Same time as ${referenceName}`;
  const m = Math.abs(minutes);
  const h = Math.floor(m / 60);
  const rest = m % 60;
  const parts = [];
  if (h) parts.push(`${h} hour${h === 1 ? "" : "s"}`);
  if (rest) parts.push(`${rest} minute${rest === 1 ? "" : "s"}`);
  return `${parts.join(" ")} ${minutes > 0 ? "ahead of" : "behind"} ${referenceName}`;
}

/** -1, 0 or 1: the calendar day in `zone` compared with `reference` at `instant`. */
export function dayDifference(zone: string, reference: string, instant: Date): -1 | 0 | 1 {
  const a = wallClockInZone(instant, zone);
  const b = wallClockInZone(instant, reference);
  const diff = Math.round((Date.UTC(a.year, a.month - 1, a.day) - Date.UTC(b.year, b.month - 1, b.day)) / 86_400_000);
  return diff > 0 ? 1 : diff < 0 ? -1 : 0;
}
