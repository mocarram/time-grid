"use client";

import {
  bestSlots,
  type CalendarDay,
  kindAt,
  nextDay,
  type Participant,
  planDay,
  type RankedSlot,
  sharedWindows,
  toParticipant,
  weeklyChanges,
} from "@domain/planner/planner";
import { formatTimeInZone } from "@domain/timezone/format";
import { wallClockInZone } from "@domain/timezone/offset";
import type { TimezoneData } from "@schemas/timezone";
import { Button, ChoiceGroup, Pill } from "@ui/ds";
import {
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Link2,
  TriangleAlert,
} from "lucide-react";
import { type CSSProperties, useEffect, useMemo, useRef, useState } from "react";

import { downloadIcs } from "./ics-download";

export interface PlannerPanelProps {
  reference: TimezoneData;
  timezones: TimezoneData[];
  instantUtc: string;
  hour12: boolean;
  defaults: { workStart: number; workEnd: number };
  onPick: (instantUtc: string) => void;
  onCopyLink: (instantUtc: string) => void;
}

const DURATIONS = ["30", "60"] as const;
/** Zones off the hour (India, Nepal) show the part hour after the number. */
const FRACTION: Record<number, string> = { 15: "¼", 30: "½", 45: "¾" };
const dayLabel = (d: CalendarDay) =>
  new Date(Date.UTC(d.year, d.month - 1, d.day)).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
const prevDay = (d: CalendarDay): CalendarDay => {
  const n = new Date(Date.UTC(d.year, d.month - 1, d.day - 1));
  return {
    year: n.getUTCFullYear(),
    month: n.getUTCMonth() + 1,
    day: n.getUTCDate(),
  };
};

/**
 * The meeting planner (spec 13): who is working when across the reference
 * zone's day, the hours everyone shares, the best times, and whether a weekly
 * meeting will move for someone when clocks change. Loaded on demand.
 */
export default function PlannerPanel({
  reference,
  timezones,
  instantUtc,
  hour12,
  defaults,
  onPick,
  onCopyLink,
}: PlannerPanelProps) {
  const zone = reference.timezone;
  const [day, setDay] = useState<CalendarDay>(() => {
    const wc = wallClockInZone(new Date(instantUtc), zone);
    return { year: wc.year, month: wc.month, day: wc.day };
  });
  const [duration, setDuration] = useState<(typeof DURATIONS)[number]>("60");
  const scroller = useRef<HTMLDivElement>(null);

  const people = useMemo<Participant[]>(() => {
    const seen = new Set<string>();
    return [reference, ...timezones]
      .filter(t => !seen.has(t.id) && seen.add(t.id))
      .map(t => toParticipant(t, defaults));
  }, [reference, timezones, defaults]);
  const slots = useMemo(() => planDay(zone, day, people), [zone, day, people]);
  const windows = useMemo(() => sharedWindows(slots), [slots]);
  const best = useMemo(
    () => bestSlots(slots, Number(duration), 3),
    [slots, duration]
  );
  const changes = useMemo(
    () => (best[0] ? weeklyChanges(zone, best[0].start, people, 8) : []),
    [zone, best, people]
  );

  const time = (ms: number, z = zone) =>
    formatTimeInZone(new Date(ms), z, { hour12 });
  const range = (s: { start: number; end: number }) =>
    `${time(s.start)} – ${time(s.end)}`;

  const summary =
    windows.length > 0
      ? `Everyone is working ${windows.map(range).join(" and ")} ${reference.city} time.`
      : best[0] && best[0].nights > 0
        ? "No time suits everyone: any meeting falls in someone's night."
        : "No time when everyone is working. The best times below keep everyone out of their night.";

  // Hour columns: the reference day's hour starts (23 or 25 on clock-change days).
  const columns = slots.filter(
    s => wallClockInZone(new Date(s.start), zone).minute === 0
  );
  const colOf = (ms: number) => {
    let i = columns.findIndex(c => c.start > ms);
    if (i < 0) i = columns.length;
    return i; // 1-based column index within the hour columns
  };
  const now = Date.parse(instantUtc);
  const cursorCol =
    columns.length &&
    now >= columns[0]!.start &&
    now < columns[0]!.start + slots.length * 15 * 60_000
      ? colOf(now)
      : null;
  const cursorFrac = cursorCol
    ? (now - columns[cursorCol - 1]!.start) / 3_600_000
    : 0;

  // On narrow screens, open the grid scrolled to the shown time.
  useEffect(() => {
    const el = scroller.current;
    if (!el || el.scrollWidth <= el.clientWidth || !cursorCol) return;
    const cell = (el.scrollWidth - 148) / columns.length;
    el.scrollLeft = Math.max(0, (cursorCol - 3) * cell);
  }, [cursorCol, columns.length]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            variant="glass"
            size="sm"
            aria-label="Previous day"
            onClick={() => setDay(prevDay)}
          >
            <ChevronLeft className="tg-icon" aria-hidden="true" />
          </Button>
          <span
            className="tg-field__label min-w-28 text-center"
            aria-live="polite"
          >
            {dayLabel(day)}
          </span>
          <Button
            variant="glass"
            size="sm"
            aria-label="Next day"
            onClick={() => setDay(nextDay)}
          >
            <ChevronRight className="tg-icon" aria-hidden="true" />
          </Button>
        </div>
        <ChoiceGroup
          label="Length"
          segmented
          className="w-52"
          value={duration}
          options={DURATIONS}
          optionLabel={d => (d === "30" ? "30 min" : "1 hour")}
          onChange={setDuration}
        />
      </div>

      <p className="tg-dialog__body m-0" role="status">
        {summary}
      </p>

      {/* The grid is a visual summary; the text above and the list below say the same. */}
      <div ref={scroller} className="tg-scroll overflow-x-auto pb-2" aria-hidden="true">
        <div
          className="tg-hours min-w-[640px]"
          style={{
            gridTemplateColumns: `148px repeat(${columns.length}, minmax(20px, 1fr))`,
          }}
        >
          <span className="tg-hours__hourhead tg-hours__corner text-left">{reference.city}</span>
          {columns.map((c, i) => {
            const h = wallClockInZone(new Date(c.start), zone).hour;
            return (
              <span key={c.start} className="tg-hours__hourhead">
                {i % 3 === 0
                  ? hour12
                    ? `${h % 12 === 0 ? 12 : h % 12}${h < 12 ? "a" : "p"}`
                    : String(h).padStart(2, "0")
                  : ""}
              </span>
            );
          })}
          {people.map(p => (
            <Row
              key={p.id}
              person={p}
              columns={columns.map(c => c.start)}
              hour12={hour12}
              at={now}
            />
          ))}
          {windows.map(w => (
            <span
              key={w.start}
              className="tg-hours__overlap"
              style={{
                gridRow: `2 / ${people.length + 2}`,
                gridColumn: `${colOf(w.start) + 1} / ${colOf(w.end - 1) + 2}`,
              }}
            />
          ))}
          {cursorCol && (
            <span
              className="tg-hours__cursor"
              style={
                {
                  gridRow: `1 / ${people.length + 2}`,
                  gridColumn: `${cursorCol + 1} / ${cursorCol + 2}`,
                  left: `${cursorFrac * 100}%`,
                } as CSSProperties
              }
            />
          )}
        </div>
      </div>

      <div className="tg-hours__legend" aria-hidden="true">
        <span>
          <i className="tg-hours__swatch bg-tg-hours-work" />
          Working
        </span>
        <span>
          <i className="tg-hours__swatch bg-tg-hours-shoulder" />
          Awake
        </span>
        <span>
          <i className="tg-hours__swatch bg-tg-hours-night" />
          Night
        </span>
        <span>
          <i className="tg-hours__swatch shadow-[inset_0_0_0_2px_var(--overlap)]" />
          Everyone working
        </span>
      </div>

      <section className="flex flex-col gap-3" aria-labelledby="best-times">
        <h3 id="best-times" className="tg-field__label m-0">
          Best times
        </h3>
        <ol className="m-0 flex list-none flex-col gap-3 p-0">
          {best.map(s => (
            <BestTime
              key={s.start}
              slot={s}
              people={people}
              title={`${range(s)} ${reference.city}`}
              time={time}
              onPick={() => onPick(new Date(s.start).toISOString())}
              onCopyLink={() => onCopyLink(new Date(s.start).toISOString())}
              onCalendar={() => downloadIcs(s, people, reference, hour12)}
            />
          ))}
        </ol>
      </section>

      {changes.length > 0 && (
        <section className="flex flex-col gap-2" aria-labelledby="weekly">
          <h3
            id="weekly"
            className="tg-field__label m-0 flex items-center gap-2"
          >
            <TriangleAlert
              className="tg-icon text-tg-warning-text"
              aria-hidden="true"
            />
            If this becomes a weekly meeting
          </h3>
          <ul className="tg-dialog__body m-0 flex list-disc flex-col gap-1 pl-5">
            {changes.slice(0, 5).map(c => (
              <li key={`${c.participantId}-${c.from}`}>
                From {dayLabel(toDay(c.from, zone))}, it moves from{" "}
                {minutes(c.before, hour12)} to {minutes(c.after, hour12)} for{" "}
                {c.name}, because clocks change.
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function toDay(ms: number, zone: string): CalendarDay {
  const wc = wallClockInZone(new Date(ms), zone);
  return { year: wc.year, month: wc.month, day: wc.day };
}

function minutes(m: number, hour12: boolean): string {
  const h = Math.floor(m / 60);
  const mm = String(m % 60).padStart(2, "0");
  if (!hour12) return `${String(h).padStart(2, "0")}:${mm}`;
  return `${h % 12 === 0 ? 12 : h % 12}:${mm} ${h < 12 ? "AM" : "PM"}`;
}

function Row({
  person,
  columns,
  hour12,
  at,
}: {
  person: Participant;
  columns: number[];
  hour12: boolean;
  at: number;
}) {
  return (
    <>
      <div className="tg-hours__who">
        <span className="tg-hours__city" title={person.name}>
          {person.name}
        </span>
        <span className="tg-hours__local">
          {formatTimeInZone(new Date(at), person.zone, { hour12 })}
        </span>
      </div>
      {columns.map(c => {
        const wc = wallClockInZone(new Date(c), person.zone);
        const kind = kindAt(person, new Date(c));
        const weekday = new Date(
          Date.UTC(wc.year, wc.month - 1, wc.day)
        ).getUTCDay();
        return (
          <span
            key={c}
            className={`tg-hours__cell tg-hours__cell--${kind}${person.workDays.includes(weekday) ? "" : "tg-hours__cell--weekend"}`}
          >
            {wc.hour}
            {FRACTION[wc.minute] ?? ""}
          </span>
        );
      })}
    </>
  );
}

function BestTime({
  slot,
  people,
  title,
  time,
  onPick,
  onCopyLink,
  onCalendar,
}: {
  slot: RankedSlot;
  people: Participant[];
  title: string;
  time: (ms: number, zone?: string) => string;
  onPick: () => void;
  onCopyLink: () => void;
  onCalendar: () => void;
}) {
  return (
    <li className="tg-glass-raised rounded-tg-control flex flex-col gap-3 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="tg-row-item__title">{title}</span>
        {slot.outside === 0 ? (
          <Pill tone="success" size="sm">
            Everyone working
          </Pill>
        ) : (
          <Pill tone={slot.nights > 0 ? "danger" : "warning"} size="sm">
            {slot.nights > 0
              ? `${slot.nights} at night`
              : `${slot.outside} outside working hours`}
          </Pill>
        )}
      </div>
      <p className="tg-row-item__sub m-0">
        {people.map(p => `${p.name} ${time(slot.start, p.zone)}`).join(" · ")}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="tinted" tone="accent" onClick={onPick}>
          Use this time
        </Button>
        <Button size="sm" onClick={onCalendar}>
          <CalendarPlus className="tg-icon" aria-hidden="true" />
          Add to calendar
        </Button>
        <Button size="sm" onClick={onCopyLink}>
          <Link2 className="tg-icon" aria-hidden="true" />
          Copy meeting link
        </Button>
      </div>
    </li>
  );
}
