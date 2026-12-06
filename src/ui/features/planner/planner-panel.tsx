"use client";

import {
  bestSlots,
  type CalendarDay,
  hourColumns,
  nextDay,
  planDay,
  startOfDay,
  statusFor,
  toParticipant,
  weeklyChanges,
} from "@domain/planner/planner";
import { formatTimeInZone } from "@domain/timezone/format";
import { wallClockInZone } from "@domain/timezone/offset";
import type { TimezoneData } from "@schemas/timezone";
import { Button, notify, Pill } from "@ui/ds";
import {
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Link2,
  TriangleAlert,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { formatDay, formatRange } from "./format";
import { downloadIcs } from "./ics-download";
import {
  formatDuration,
  type Range,
  RangePicker,
  type Row,
} from "./range-picker";

export interface PlannerPanelProps {
  reference: TimezoneData;
  timezones: TimezoneData[];
  instantUtc: string;
  hour12: boolean;
  defaults: { workStart: number; workEnd: number };
  onPick: (instantUtc: string) => void;
  onCopyLink: (instantUtc: string) => void;
}

const HOUR = 3_600_000;
const LENGTHS = [15, 30, 45, 60, 90, 120, 180, 240, 360, 480];
const TITLE = "Team meeting";

const prevDay = (d: CalendarDay): CalendarDay => {
  const n = new Date(Date.UTC(d.year, d.month - 1, d.day - 1));
  return {
    year: n.getUTCFullYear(),
    month: n.getUTCMonth() + 1,
    day: n.getUTCDate(),
  };
};
const dayOf = (ms: number, zone: string): CalendarDay => {
  const wc = wallClockInZone(new Date(ms), zone);
  return { year: wc.year, month: wc.month, day: wc.day };
};
const fmtWork = (m: number, hour12: boolean) => {
  const h = Math.floor(m / 60) % 24;
  const mm = m % 60 ? `:${String(m % 60).padStart(2, "0")}` : "";
  return hour12
    ? `${h % 12 || 12}${mm}${h < 12 ? "a" : "p"}`
    : `${String(h).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const fmtDays = (days: readonly number[]) =>
  days.length === 5 && [1, 2, 3, 4, 5].every(d => days.includes(d))
    ? "Mon–Fri"
    : days.map(d => DAY_NAMES[d]).join(" ");
const utcStamp = (ms: number) =>
  new Date(ms)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");

/**
 * The meeting planner (spec 13): choose a time by dragging across everyone's
 * day, see what it means for each person, take the best times, and send it to
 * a calendar or as a link. Loaded on demand.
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
  const [day, setDay] = useState<CalendarDay>(() =>
    dayOf(Date.parse(instantUtc), zone)
  );
  const [now] = useState(() => Date.now());

  const rows = useMemo<Row[]>(() => {
    const seen = new Set<string>();
    return [reference, ...timezones]
      .filter(t => !seen.has(t.id) && seen.add(t.id))
      .map(t => {
        const person = toParticipant(t, defaults);
        const where = t.label ? `${t.city}, ${t.country}` : t.country;
        return {
          person,
          title: t.label || t.city,
          sub: `${where} · ${fmtWork(person.workStart, hour12)}–${fmtWork(person.workEnd, hour12)} ${fmtDays(person.workDays)}`,
        };
      });
  }, [reference, timezones, defaults, hour12]);
  const people = useMemo(() => rows.map(r => r.person), [rows]);

  const dayStart = useMemo(() => startOfDay(zone, day), [zone, day]);
  const dayEnd = useMemo(() => startOfDay(zone, nextDay(day)), [zone, day]);
  const columns = useMemo(() => hourColumns(zone, day), [zone, day]);
  const slots = useMemo(() => planDay(zone, day, people), [zone, day, people]);

  // Start on the best hour of the day.
  const [range, setRange] = useState<Range>(() => {
    const [best] = bestSlots(slots, 60, 1);
    return best
      ? { start: best.start, end: best.end }
      : { start: dayStart + 9 * HOUR, end: dayStart + 10 * HOUR };
  });
  const length = range.end - range.start;
  const best = useMemo(
    () => bestSlots(slots, length / 60_000, 3),
    [slots, length]
  );
  // The weekly check and the calendar links catch up once the band stops
  // moving, so a drag never waits on them.
  const settled = useSettled(range, 200);
  const changes = useMemo(
    () => weeklyChanges(zone, settled.start, people, 8),
    [zone, settled.start, people]
  );

  const statuses = people.map(p => statusFor(p, range.start, range.end));
  const outside = statuses.filter(s => s !== "working").length;
  const nights = statuses.filter(s => s === "night").length;

  // Move to another day keeping the time of day and the length.
  const goTo = (next: CalendarDay) => {
    const offset = range.start - dayStart;
    const start = startOfDay(zone, next) + offset;
    setDay(next);
    setRange({ start, end: start + length });
  };

  const times = (r0: Range = range) =>
    `${formatDuration(r0.end - r0.start)} meeting\n` +
    rows
      .map(
        r =>
          `${r.person.name}: ${formatDay(r0.start, r.person.zone)}, ${formatRange(r0.start, r0.end, r.person.zone, hour12)}`
      )
      .join("\n");
  const copyTimes = async () => {
    try {
      await navigator.clipboard.writeText(times(range));
      notify({
        tone: "success",
        title: "Times copied",
        description: "Each person's local time, ready to paste.",
      });
    } catch {
      notify({
        tone: "danger",
        title: "Couldn't copy",
        description: "The browser blocked the clipboard.",
      });
    }
  };
  const details = encodeURIComponent(times(settled));
  const google = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(TITLE)}&dates=${utcStamp(settled.start)}/${utcStamp(settled.end)}&details=${details}`;
  const outlook = `https://outlook.live.com/calendar/0/deeplink/compose?subject=${encodeURIComponent(TITLE)}&startdt=${encodeURIComponent(new Date(settled.start).toISOString())}&enddt=${encodeURIComponent(new Date(settled.end).toISOString())}&body=${details}`;

  const lengthOptions = [
    ...new Set([...LENGTHS, Math.round(length / 60_000)]),
  ].sort((a, b) => a - b);
  // The Start menu's options change with the day, not with the chosen time.
  const startOptions = useMemo(() => {
    const out: { t: number; label: string }[] = [];
    for (let t = dayStart; t < dayEnd; t += 15 * 60_000)
      out.push({ t, label: formatTimeInZone(new Date(t), zone, { hour12 }) });
    return out;
  }, [dayStart, dayEnd, zone, hour12]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            variant="glass"
            size="sm"
            aria-label="Previous day"
            onClick={() => goTo(prevDay(day))}
          >
            <ChevronLeft className="tg-icon" aria-hidden="true" />
          </Button>
          <span className="tg-field__label min-w-28 text-center">
            {formatDay(dayStart + HOUR, zone)}
          </span>
          <Button
            variant="glass"
            size="sm"
            aria-label="Next day"
            onClick={() => goTo(nextDay(day))}
          >
            <ChevronRight className="tg-icon" aria-hidden="true" />
          </Button>
          <Button
            variant="glass"
            size="sm"
            onClick={() => goTo(dayOf(Date.now(), zone))}
          >
            Today
          </Button>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="tg-field">
            <span className="tg-field__label">Start</span>
            <select
              className="tg-input"
              value={range.start}
              onChange={e => {
                const start = Number(e.target.value);
                setRange({ start, end: Math.min(dayEnd, start + length) });
              }}
            >
              {startOptions.map(o => (
                <option key={o.t} value={o.t}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <label className="tg-field">
            <span className="tg-field__label">Length</span>
            <select
              className="tg-input"
              value={Math.round(length / 60_000)}
              onChange={e =>
                setRange({
                  start: range.start,
                  end: Math.min(
                    dayEnd,
                    range.start + Number(e.target.value) * 60_000
                  ),
                })
              }
            >
              {lengthOptions.map(m => (
                <option key={m} value={m}>
                  {formatDuration(m * 60_000)}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div
        className="flex flex-wrap items-center gap-x-3 gap-y-1"
        role="status"
      >
        <span className="tg-field__label text-tg-text">
          {formatDay(range.start, zone)},{" "}
          {formatRange(range.start, range.end, zone, hour12)} {reference.city} ·{" "}
          {formatDuration(length)}
        </span>
        {outside === 0 ? (
          <Pill tone="success" size="sm">
            Everyone working
          </Pill>
        ) : (
          <Pill tone={nights ? "danger" : "warning"} size="sm">
            {nights ? `${nights} at night` : `${outside} outside working hours`}
          </Pill>
        )}
      </div>

      <RangePicker
        rows={rows}
        referenceCity={reference.city}
        columns={columns}
        dayStart={dayStart}
        dayEnd={dayEnd}
        slots={slots}
        range={range}
        onChange={setRange}
        hour12={hour12}
        now={now}
      />

      <div className="tg-range__legend" aria-hidden="true">
        <span>
          <i className="tg-range__swatch tg-range__swatch--work" />
          Working
        </span>
        <span>
          <i className="tg-range__swatch tg-range__swatch--shoulder" />
          Awake
        </span>
        <span>
          <i className="tg-range__swatch tg-range__swatch--off" />
          Day off
        </span>
        <span>
          <i className="tg-range__swatch tg-range__swatch--night" />
          Night
        </span>
        <span>
          <i className="tg-range__swatch tg-range__swatch--overlap" />
          Everyone working
        </span>
        <span>
          <i className="tg-range__swatch tg-range__swatch--change" />
          Clocks change
        </span>
      </div>
      <p className="tg-field__hint m-0">
        Drag across the hours to choose a time; drag an edge to resize or the
        middle to move it. With the time focused, the arrow keys move it 15
        minutes (Shift: an hour).
      </p>

      <div
        className="flex flex-wrap items-center gap-2"
        aria-label="Best times"
        role="group"
      >
        <span className="tg-field__hint">
          Best for {formatDuration(length)}:
        </span>
        {best.map(s => (
          <Button
            key={s.start}
            size="sm"
            onClick={() => setRange({ start: s.start, end: s.end })}
          >
            {formatRange(s.start, s.end, zone, hour12)}
            <span className="tg-field__hint">
              {s.outside === 0
                ? "everyone working"
                : s.nights
                  ? `${s.nights} at night`
                  : `${s.outside} outside hours`}
            </span>
          </Button>
        ))}
      </div>

      {changes.length > 0 && (
        <section className="flex flex-col gap-1" aria-labelledby="weekly">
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
                From {formatDay(c.from, zone)}, it moves from{" "}
                {clock(c.before, hour12)} to {clock(c.after, hour12)} for{" "}
                {c.name}, because clocks change.
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          variant="tinted"
          tone="accent"
          onClick={() => onPick(new Date(range.start).toISOString())}
        >
          Use this time
        </Button>
        <Button onClick={() => downloadIcs(range, people, reference, hour12)}>
          <CalendarPlus className="tg-icon" aria-hidden="true" />
          Download .ics
        </Button>
        <Button asChild>
          <a href={google} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="tg-icon" aria-hidden="true" />
            Google Calendar
          </a>
        </Button>
        <Button asChild>
          <a href={outlook} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="tg-icon" aria-hidden="true" />
            Outlook.com
          </a>
        </Button>
        <Button onClick={() => void copyTimes()}>
          <Copy className="tg-icon" aria-hidden="true" />
          Copy times
        </Button>
        <Button onClick={() => onCopyLink(new Date(range.start).toISOString())}>
          <Link2 className="tg-icon" aria-hidden="true" />
          Copy meeting link
        </Button>
      </div>
    </div>
  );
}

function clock(m: number, hour12: boolean): string {
  const h = Math.floor(m / 60);
  const mm = String(m % 60).padStart(2, "0");
  return hour12
    ? `${h % 12 || 12}:${mm} ${h < 12 ? "AM" : "PM"}`
    : `${String(h).padStart(2, "0")}:${mm}`;
}

/** The value once it has stopped changing for `ms`. */
function useSettled<T>(value: T, ms: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return settled;
}
