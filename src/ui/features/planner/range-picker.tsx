"use client";

import {
  kindAt,
  type Participant,
  type RangeStatus,
  sharedWindows,
  type Slot,
  snapToSlot,
  statusFor,
} from "@domain/planner/planner";
import { formatTimeInZone } from "@domain/timezone/format";
import { offsetMinutesAt, wallClockInZone } from "@domain/timezone/offset";
import {
  formatOffsetDifference,
  offsetDifferenceMinutes,
} from "@domain/timezone/relative";
import { Pill } from "@ui/ds";
import { House } from "lucide-react";
import {
  type CSSProperties,
  type KeyboardEvent,
  memo,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";

import type { Tone } from "@/design-system";

import { formatDay, formatRange } from "./format";

export interface Range {
  start: number;
  end: number;
}

export interface Row {
  person: Participant;
  title: string;
  sub: string;
}

interface RangePickerProps {
  /** The reference zone's row first. */
  rows: Row[];
  referenceCity: string;
  /** Real hour starts of the reference day (23 to 25 of them). */
  columns: number[];
  dayStart: number;
  dayEnd: number;
  slots: Slot[];
  range: Range;
  onChange: (range: Range) => void;
  hour12: boolean;
  now: number;
}

const HOUR = 3_600_000;
const SLOT = 15 * 60_000;
const DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

export const STATUS: Record<RangeStatus, { text: string; tone: Tone }> = {
  working: { text: "Working", tone: "success" },
  early: { text: "Early", tone: "warning" },
  late: { text: "Late", tone: "warning" },
  "day-off": { text: "Day off", tone: "warning" },
  night: { text: "Night", tone: "danger" },
};

type Drag =
  | { mode: "create"; anchor: number; moved: boolean }
  | { mode: "move"; offset: number; length: number }
  | { mode: "start" | "end" }
  | { mode: "tap"; x: number; y: number; at: number };

/**
 * Design-system TimeRangePicker (design-system/components/TimeRangePicker):
 * drag across the hours to choose a time, drag an edge to resize it or the
 * middle to move it; keys move it in 15-minute steps. Snaps to 15 minutes.
 */
export function RangePicker({
  rows,
  referenceCity,
  columns,
  dayStart,
  dayEnd,
  slots,
  range,
  onChange,
  hour12,
  now,
}: RangePickerProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const [dragging, setDragging] = useState(false);
  const n = rows.length;
  const hours = (ms: number) => (ms - dayStart) / HOUR;
  const at = (h: number) => `calc(var(--range-cell) * ${h})`;
  const span: CSSProperties = {
    top: "var(--range-ruler)",
    height: `calc((var(--range-row) + 1px) * ${n})`,
  };

  const clamp = (r: Range): Range => {
    let { start, end } = r;
    start = Math.max(dayStart, Math.min(start, dayEnd - SLOT));
    end = Math.min(dayEnd, Math.max(end, start + SLOT));
    return { start, end };
  };
  // Most pointer moves stay inside one 15-minute slot: only a real change
  // re-renders the planner.
  const apply = (next: Range) => {
    if (next.start !== range.start || next.end !== range.end) onChange(next);
  };
  const set = (start: number, end: number) =>
    apply(
      clamp({
        start: snapToSlot(start, dayStart),
        end: snapToSlot(end, dayStart),
      })
    );

  // The time under the pointer, from the first track's box (so scrolling
  // needs no bookkeeping).
  const msAt = (clientX: number) => {
    const track = board.current?.querySelector<HTMLElement>("[data-track]");
    if (!track) return dayStart;
    const box = track.getBoundingClientRect();
    return (
      dayStart + ((clientX - box.left) / (box.width / columns.length)) * HOUR
    );
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    const handle = target.closest<HTMLElement>("[data-edge]");
    const band = target.closest("[data-band]");
    const track = target.closest("[data-track]");
    if (!handle && !band && !track) return;
    const ms = msAt(e.clientX);
    if (handle)
      drag.current = {
        mode: handle.dataset.edge === "start" ? "start" : "end",
      };
    else if (band)
      drag.current = {
        mode: "move",
        offset: ms - range.start,
        length: range.end - range.start,
      };
    else if (e.pointerType === "touch") {
      // Let the finger scroll the board; a tap (no movement) picks the hour.
      drag.current = { mode: "tap", x: e.clientX, y: e.clientY, at: ms };
      return;
    } else
      drag.current = {
        mode: "create",
        anchor: snapToSlot(ms, dayStart),
        moved: false,
      };
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
  };

  const dragTo = (d: Drag, clientX: number) => {
    const ms = msAt(clientX);
    if (d.mode === "create") {
      const t = snapToSlot(ms, dayStart);
      set(Math.min(d.anchor, t), Math.max(d.anchor, t));
    } else if (d.mode === "move") {
      const start = Math.min(
        Math.max(snapToSlot(ms - d.offset, dayStart), dayStart),
        dayEnd - d.length
      );
      apply({ start, end: start + d.length });
    } else if (d.mode === "start")
      set(Math.min(ms, range.end - SLOT), range.end);
    else if (d.mode === "end")
      set(range.start, Math.max(ms, range.start + SLOT));
  };

  // Pointers can fire several moves a frame; draw once per frame.
  const pending = useRef<{ frame: number; run: () => void } | null>(null);
  const flush = () => {
    const p = pending.current;
    if (!p) return;
    pending.current = null;
    cancelAnimationFrame(p.frame);
    p.run();
  };
  useEffect(() => () => cancelAnimationFrame(pending.current?.frame ?? 0), []);

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    if (d.mode === "tap") {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) drag.current = null;
      return;
    }
    if (d.mode === "create") d.moved = true;
    const x = e.clientX;
    if (pending.current) cancelAnimationFrame(pending.current.frame);
    pending.current = {
      frame: requestAnimationFrame(() => {
        pending.current = null;
        dragTo(d, x);
      }),
      run: () => dragTo(d, x),
    };
  };

  const onPointerUp = () => {
    flush();
    const d = drag.current;
    drag.current = null;
    setDragging(false);
    if (
      !d ||
      (d.mode === "create" && d.moved) ||
      (d.mode !== "create" && d.mode !== "tap")
    )
      return;
    // A click or tap picks that hour, keeping a longer length.
    const point = d.mode === "tap" ? d.at : d.anchor;
    const start = dayStart + Math.floor((point - dayStart) / HOUR) * HOUR;
    set(
      start,
      Math.min(dayEnd, start + Math.max(HOUR, range.end - range.start))
    );
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const step = (e.shiftKey ? HOUR : SLOT) * (e.key === "ArrowLeft" ? -1 : 1);
    const edge = (e.target as HTMLElement).dataset.edge;
    const { start, end } = range;
    const length = end - start;
    if (e.key === "Home") apply({ start: dayStart, end: dayStart + length });
    else if (e.key === "End") apply({ start: dayEnd - length, end: dayEnd });
    else if (edge === "start") set(Math.min(start + step, end - SLOT), end);
    else if (edge === "end") set(start, Math.max(end + step, start + SLOT));
    else {
      const s = Math.min(Math.max(start + step, dayStart), dayEnd - length);
      apply({ start: s, end: s + length });
    }
  };

  // Open with the chosen time in view (the board is wider than a phone).
  useEffect(() => {
    const el = scroller.current;
    const b = board.current;
    if (!el || !b || el.scrollWidth <= el.clientWidth) return;
    const cell =
      parseFloat(getComputedStyle(b).getPropertyValue("--range-cell")) || 44;
    // Centre the chosen time in the hours area.
    const middle = (((range.start + range.end) / 2 - dayStart) / HOUR) * cell;
    el.scrollLeft = Math.max(0, middle - el.clientWidth / 2);
    // Only when the day changes, not while the user drags.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dayStart]);

  const reference = rows[0]!.person;
  const label = `${formatRange(range.start, range.end, reference.zone, hour12)} · ${duration(range.end - range.start)}`;
  const windows = sharedWindows(slots);

  return (
    <div className="tg-range">
      <div className="tg-range__names">
        <span className="tg-range__corner" aria-hidden="true">
          {referenceCity} time
        </span>
        {rows.map((row, i) => {
          const status = STATUS[statusFor(row.person, range.start, range.end)];
          const diff =
            i === 0
              ? null
              : offsetDifferenceMinutes(
                  row.person.zone,
                  reference.zone,
                  new Date(range.start)
                );
          return (
            <div key={row.person.id} className="tg-range__who">
              <div className="min-w-0">
                <div className="tg-range__name">
                  {i === 0 && (
                    <House className="tg-icon" aria-label="Reference" />
                  )}
                  <span className="tg-range__person" title={row.title}>
                    {row.title}
                  </span>
                  {diff !== null && (
                    <span className="tg-range__diff">
                      {formatOffsetDifference(diff)}
                    </span>
                  )}
                </div>
                <div className="tg-range__sub" title={row.sub}>
                  {row.sub}
                </div>
              </div>
              <div className="tg-range__local">
                <span className="tg-range__time">
                  {formatRange(range.start, range.end, row.person.zone, hour12)}
                </span>
                <span>
                  <Pill size="sm" tone={status.tone}>
                    {status.text}
                  </Pill>{" "}
                  <span className="tg-range__date">
                    {formatDay(range.start, row.person.zone)}
                  </span>
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div ref={scroller} className="tg-range__hours tg-scroll">
        <div
          ref={board}
          className="tg-range__board"
          style={{
            width: `calc(var(--range-cell) * ${columns.length} + 8px)`,
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <div className="tg-range__ruler" aria-hidden="true">
            {columns.map((c, i) => {
              const h = wallClockInZone(new Date(c), reference.zone).hour;
              return (
                <span key={c} className="tg-range__tick">
                  {i % 3 === 0
                    ? hour12
                      ? `${h % 12 || 12}${h < 12 ? "a" : "p"}`
                      : String(h).padStart(2, "0")
                    : ""}
                </span>
              );
            })}
          </div>

          {/* Each person's hours; their names column says the same in words. */}
          {rows.map(row => (
            <div
              key={row.person.id}
              className="tg-range__row"
              aria-hidden="true"
            >
              <Track person={row.person} columns={columns} hour12={hour12} />
            </div>
          ))}

          {windows.map(w => (
            <span
              key={w.start}
              className="tg-range__overlap"
              style={{
                ...span,
                left: `calc(${at(hours(w.start))} - 2px)`,
                width: `calc(var(--range-cell) * ${hours(w.end) - hours(w.start)})`,
              }}
              aria-hidden="true"
            />
          ))}
          {now >= dayStart && now < dayEnd && (
            <span
              className="tg-range__now"
              style={{ ...span, left: at(hours(now)) }}
              aria-hidden="true"
            />
          )}
          <div
            data-band=""
            data-dragging={dragging ? "" : undefined}
            className="tg-range__band"
            tabIndex={0}
            role="group"
            aria-roledescription="time range"
            aria-label={`Chosen time: ${label}, ${referenceCity} time. Arrow keys move it; with Shift, by an hour.`}
            style={{
              ...span,
              left: at(hours(range.start)),
              width: `calc(var(--range-cell) * ${hours(range.end) - hours(range.start)})`,
              transition: dragging ? "none" : undefined,
            }}
            onKeyDown={onKeyDown}
          >
            <span className="tg-range__label" aria-hidden="true">
              {label}
            </span>
            <button
              type="button"
              data-edge="start"
              className="tg-range__handle tg-range__handle--start"
              aria-label={`Start, ${formatTimeInZone(new Date(range.start), reference.zone, { hour12 })}. Arrow keys change it`}
            />
            <button
              type="button"
              data-edge="end"
              className="tg-range__handle tg-range__handle--end"
              aria-label={`End, ${formatTimeInZone(new Date(range.end), reference.zone, { hour12 })}. Arrow keys change it`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function duration(ms: number): string {
  const m = Math.round(ms / 60_000);
  const h = Math.floor(m / 60);
  const r = m % 60;
  return h && r ? `${h} h ${r} min` : h ? `${h} h` : `${r} min`;
}
export { duration as formatDuration };

const FRACTION: Record<number, string> = { 15: ":15", 30: ":30", 45: ":45" };

/** One person's hour cells. Memoised: it changes with the day, not the chosen time. */
const Track = memo(function Track({
  person,
  columns,
  hour12,
}: {
  person: Participant;
  columns: number[];
  hour12: boolean;
}) {
  return (
    <div className="tg-range__track" data-track="">
      {columns.map((c, i) => {
        const wc = wallClockInZone(new Date(c), person.zone);
        const prev =
          i > 0
            ? wallClockInZone(new Date(columns[i - 1]!), person.zone)
            : null;
        const change =
          i > 0 &&
          offsetMinutesAt(person.zone, new Date(c)) !==
            offsetMinutesAt(person.zone, new Date(columns[i - 1]!));
        const newDay = prev !== null && prev.day !== wc.day && wc.hour === 0;
        const cls = `tg-range__cell${change ? " tg-range__cell--change" : ""}`;
        if (newDay) {
          const weekday = new Date(
            Date.UTC(wc.year, wc.month - 1, wc.day)
          ).getUTCDay();
          return (
            <span key={c} className={`${cls} tg-range__cell--newday`}>
              <b>{DAYS[weekday]}</b>
              {wc.day}
            </span>
          );
        }
        const kind = kindAt(person, new Date(c + 60_000));
        return (
          <span key={c} className={`${cls} tg-range__cell--${kind}`}>
            <b>
              {hour12 ? wc.hour % 12 || 12 : wc.hour}
              {FRACTION[wc.minute] ?? ""}
            </b>
            {hour12 ? (wc.hour < 12 ? "am" : "pm") : ""}
          </span>
        );
      })}
    </div>
  );
});
