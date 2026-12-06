// Meeting planner: when can everyone meet? Pure functions over real instants,
// so days of 23 or 25 hours (DST) come out right.

import { offsetMinutesAt, wallClockInZone } from "../timezone/offset";

/** Working hours; awake but outside them; a non-working day (awake); night (22:00 to 07:00). */
export type HourKind = "work" | "shoulder" | "off" | "night";

export interface Participant {
  id: string;
  name: string;
  zone: string;
  /** Working hours, minutes after midnight local time; end is exclusive. */
  workStart: number;
  workEnd: number;
  /** Working weekdays, 0 Sunday to 6 Saturday. */
  workDays: readonly number[];
}

export interface CalendarDay {
  year: number;
  month: number; // 1-12
  day: number;
}

export interface Slot {
  /** UTC ms of the slot's start. */
  start: number;
  /** One entry per participant, in order. */
  kinds: HourKind[];
}

export interface Window {
  start: number;
  end: number;
}

export interface RankedSlot extends Window {
  /** People in their night (22:00 to 07:00) for any part of it. */
  nights: number;
  /** People outside working hours for any part of it. */
  outside: number;
}

export const SLOT_MINUTES = 15;
const SLOT_MS = SLOT_MINUTES * 60_000;
/** Night is 22:00 to 07:00 local time. */
export const NIGHT_START = 22 * 60;
export const NIGHT_END = 7 * 60;
export const WEEKDAYS = [1, 2, 3, 4, 5] as const;

const weekday = (d: CalendarDay) =>
  new Date(Date.UTC(d.year, d.month - 1, d.day)).getUTCDay();

export function kindAt(p: Participant, instant: Date): HourKind {
  const wc = wallClockInZone(instant, p.zone);
  const m = wc.hour * 60 + wc.minute;
  const workday = p.workDays.includes(weekday(wc));
  if (workday && m >= p.workStart && m < p.workEnd) return "work";
  if (m >= NIGHT_START || m < NIGHT_END) return "night";
  return workday ? "shoulder" : "off";
}

/** How a chosen time sits with one person, worst first: night, day off, early or late. */
export type RangeStatus = "working" | "early" | "late" | "day-off" | "night";

export function statusFor(
  p: Participant,
  start: number,
  end: number
): RangeStatus {
  let night = false;
  let off = false;
  let early: boolean | null = null;
  for (let t = start; t < end; t += SLOT_MS) {
    const k = kindAt(p, new Date(t));
    if (k === "night") night = true;
    else if (k === "off") off = true;
    else if (k === "shoulder" && early === null) {
      const wc = wallClockInZone(new Date(t), p.zone);
      early = wc.hour * 60 + wc.minute < p.workStart;
    }
  }
  if (night) return "night";
  if (off) return "day-off";
  if (early !== null) return early ? "early" : "late";
  return "working";
}

/** The real hour starts of the reference zone's day: 23 or 25 on clock-change days. */
export function hourColumns(referenceZone: string, day: CalendarDay): number[] {
  const start = startOfDay(referenceZone, day);
  const end = startOfDay(referenceZone, nextDay(day));
  const cols: number[] = [];
  for (let t = start; t < end; t += 60 * 60_000) cols.push(t);
  return cols;
}

/** Round to the nearest 15-minute step from the start of the day. */
export const snapToSlot = (ms: number, dayStart: number) =>
  dayStart + Math.round((ms - dayStart) / SLOT_MS) * SLOT_MS;

const sameDay = (a: CalendarDay, b: CalendarDay) =>
  a.year === b.year && a.month === b.month && a.day === b.day;

/** The first instant of a calendar day in a zone (midnight, or later if a DST jump skips it). */
export function startOfDay(zone: string, d: CalendarDay): number {
  const naive = Date.UTC(d.year, d.month - 1, d.day);
  let t = naive - offsetMinutesAt(zone, new Date(naive)) * 60_000;
  t = naive - offsetMinutesAt(zone, new Date(t)) * 60_000;
  // Before the day (midnight skipped, or offset guessed across a change): step in.
  for (
    let i = 0;
    i < 16 && !sameDay(wallClockInZone(new Date(t), zone), d);
    i++
  )
    t += SLOT_MS;
  // After midnight because of a guess across a change: step back while still the same day.
  for (
    let i = 0;
    i < 16 && sameDay(wallClockInZone(new Date(t - SLOT_MS), zone), d);
    i++
  )
    t -= SLOT_MS;
  return t;
}

export function nextDay(d: CalendarDay): CalendarDay {
  const n = new Date(Date.UTC(d.year, d.month - 1, d.day + 1));
  return {
    year: n.getUTCFullYear(),
    month: n.getUTCMonth() + 1,
    day: n.getUTCDate(),
  };
}

/** Every 15-minute slot of the reference zone's day, with each person's kind of hour. */
export function planDay(
  referenceZone: string,
  day: CalendarDay,
  people: readonly Participant[]
): Slot[] {
  const start = startOfDay(referenceZone, day);
  const end = startOfDay(referenceZone, nextDay(day));
  const slots: Slot[] = [];
  for (let t = start; t < end; t += SLOT_MS) {
    const at = new Date(t);
    slots.push({ start: t, kinds: people.map(p => kindAt(p, at)) });
  }
  return slots;
}

/** Runs of slots where everyone is in working hours. */
export function sharedWindows(slots: readonly Slot[]): Window[] {
  const out: Window[] = [];
  for (const s of slots) {
    if (s.kinds.length === 0 || !s.kinds.every(k => k === "work")) continue;
    const last = out.at(-1);
    if (last && last.end === s.start) last.end = s.start + SLOT_MS;
    else out.push({ start: s.start, end: s.start + SLOT_MS });
  }
  return out;
}

/**
 * The best meeting times of the given length, best first and not overlapping:
 * everyone working, then the fewest people outside working hours, and nobody's
 * night when it can be avoided (nights count before anything else).
 */
export function bestSlots(
  slots: readonly Slot[],
  durationMinutes: number,
  count = 3
): RankedSlot[] {
  const n = Math.max(1, Math.round(durationMinutes / SLOT_MINUTES));
  const people = slots[0]?.kinds.length ?? 0;
  const candidates: RankedSlot[] = [];
  for (let i = 0; i + n <= slots.length; i++) {
    let nights = 0;
    let outside = 0;
    for (let p = 0; p < people; p++) {
      let night = false;
      let off = false;
      for (let j = i; j < i + n; j++) {
        const k = slots[j]!.kinds[p];
        if (k === "night") night = true;
        if (k !== "work") off = true;
      }
      if (night) nights++;
      if (off) outside++;
    }
    candidates.push({
      start: slots[i]!.start,
      end: slots[i]!.start + n * SLOT_MS,
      nights,
      outside,
    });
  }
  candidates.sort(
    (a, b) => a.nights - b.nights || a.outside - b.outside || a.start - b.start
  );
  const chosen: RankedSlot[] = [];
  for (const c of candidates) {
    if (chosen.length >= count) break;
    if (chosen.every(x => c.end <= x.start || c.start >= x.end)) chosen.push(c);
  }
  return chosen;
}

export interface WeeklyChange {
  participantId: string;
  name: string;
  /** UTC ms of the first meeting at the new local time. */
  from: number;
  /** Local minutes after midnight before and after. */
  before: number;
  after: number;
}

/**
 * For a weekly meeting held at the same reference wall-clock time, who sees it
 * move in their own day over the coming weeks (the US and EU change clocks on
 * different Sundays, so for a few weeks the gaps shift).
 */
export function weeklyChanges(
  referenceZone: string,
  meeting: number,
  people: readonly Participant[],
  weeks = 8
): WeeklyChange[] {
  const ref = wallClockInZone(new Date(meeting), referenceZone);
  const refMinutes = ref.hour * 60 + ref.minute;
  const at = (k: number): number => {
    const day = new Date(Date.UTC(ref.year, ref.month - 1, ref.day + 7 * k));
    const d = {
      year: day.getUTCFullYear(),
      month: day.getUTCMonth() + 1,
      day: day.getUTCDate(),
    };
    // The same wall-clock time that week (first 15-minute slot at or after it).
    let t = startOfDay(referenceZone, d) + refMinutes * 60_000;
    for (let i = 0; i < 12; i++) {
      const wc = wallClockInZone(new Date(t), referenceZone);
      const diff = refMinutes - (wc.hour * 60 + wc.minute);
      if (diff === 0 || !sameDay(wc, d)) break;
      t += diff * 60_000;
    }
    return t;
  };
  const local = (zone: string, t: number) => {
    const wc = wallClockInZone(new Date(t), zone);
    return wc.hour * 60 + wc.minute;
  };
  const changes: WeeklyChange[] = [];
  let prev = meeting;
  for (let k = 1; k <= weeks; k++) {
    const t = at(k);
    for (const p of people) {
      const before = local(p.zone, prev);
      const after = local(p.zone, t);
      if (before !== after)
        changes.push({
          participantId: p.id,
          name: p.name,
          from: t,
          before,
          after,
        });
    }
    prev = t;
  }
  return changes;
}

/** A card as a planner participant; missing details come from the defaults. */
export function toParticipant(
  t: {
    id: string;
    city: string;
    timezone: string;
    label?: string;
    workStart?: number;
    workEnd?: number;
    workDays?: readonly number[];
  },
  defaults: { workStart: number; workEnd: number; workDays?: readonly number[] }
): Participant {
  return {
    id: t.id,
    name: t.label ? `${t.label} (${t.city})` : t.city,
    zone: t.timezone,
    workStart: t.workStart ?? defaults.workStart,
    workEnd: t.workEnd ?? defaults.workEnd,
    workDays: t.workDays ?? defaults.workDays ?? WEEKDAYS,
  };
}
