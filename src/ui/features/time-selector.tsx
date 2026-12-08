"use client";

import {
  changeDateInZone,
  minutesToInstantInZone,
  timeToMinutesInZone,
} from "@domain/time-state/travel";
import {
  formatDateInZone,
  formatDayInZone,
  formatTimeInZone,
} from "@domain/timezone/format";
import { wallClockInZone } from "@domain/timezone/offset";
import * as SliderPrimitive from "@radix-ui/react-slider";
import { Button, Popover, PopoverContent, PopoverTrigger } from "@ui/ds";
import { Calendar as CalendarIcon, ChevronDown, Clock } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";

// The date picker (react-day-picker and date-fns, about 30 KB gzipped) is only
// needed once the popover opens, so it loads then. Hovering or focusing the
// date button starts the download early.
const loadCalendar = () => import("@ui/ds/calendar").then(m => m.Calendar);
const Calendar = dynamic(loadCalendar, {
  ssr: false,
  loading: () => <div className="h-[296px] w-[248px]" aria-busy="true" />,
});
export const preloadCalendar = () => void loadCalendar();

const DAY_MINUTES = 1440;
const MAX_MINUTE = DAY_MINUTES - 1;
const STEP = 15;

const pct = (minutes: number) => `${(minutes / MAX_MINUTE) * 100}%`;

interface TimeSelectorProps {
  /** UTC instant currently shown. */
  instantUtc: string;
  /** IANA zone the slider operates in. */
  zone: string;
  /** City name, for the slider's accessible name. */
  city: string;
  hour12?: boolean;
  /** Working hours shaded on the track, minutes after midnight. */
  workStart?: number;
  workEnd?: number;
  /** First column of the calendar: 0 Sunday, 1 Monday, 6 Saturday. */
  weekStartsOn?: 0 | 1 | 6;
  onChange: (instantUtc: string) => void;
}

/** Design-system TimeScrubber (design-system/components/TimeScrubber). */
export function TimeSelector({
  instantUtc,
  zone,
  city,
  hour12 = true,
  workStart = 9 * 60,
  workEnd = 17 * 60,
  weekStartsOn = 1,
  onChange,
}: TimeSelectorProps) {
  const [calendarOpen, setCalendarOpen] = useState(false);
  const instant = new Date(instantUtc);
  // Controlled by the store: each move renders once.
  const minutes = timeToMinutesInZone(instantUtc, zone);
  const wc = wallClockInZone(instant, zone);
  const now = new Date();
  const today = wallClockInZone(now, zone);
  const isToday =
    today.year === wc.year && today.month === wc.month && today.day === wc.day;
  const nowMinutes = today.hour * 60 + today.minute;
  const dateLabel = formatDateInZone(instant, zone);
  const timeLabel = formatTimeInZone(instant, zone, { hour12 });

  const handleDate = (date: Date | undefined) => {
    if (!date) return;
    onChange(
      changeDateInZone(
        instantUtc,
        zone,
        date.getFullYear(),
        date.getMonth() + 1,
        date.getDate()
      )
    );
    setCalendarOpen(false);
  };

  const ticks = hour12
    ? ["12 AM", "6 AM", "12 PM", "6 PM", "11:59 PM"]
    : ["00:00", "06:00", "12:00", "18:00", "23:59"];

  return (
    <div className="tg-scrubber">
      <div className="tg-scrubber__head">
        <span className="tg-scrubber__title">
          <Clock className="tg-icon" aria-hidden="true" />
          Set Time
        </span>
        <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="tinted"
              size="sm"
              tone="accent"
              aria-label={`Date: ${formatDayInZone(instant, zone)} ${dateLabel}. Change date`}
              title="Change date"
              onPointerEnter={preloadCalendar}
              onFocus={preloadCalendar}
            >
              <CalendarIcon className="tg-icon" aria-hidden="true" />
              {dateLabel}
              <ChevronDown className="tg-icon" aria-hidden="true" />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" aria-label="Choose a date">
            <Calendar
              mode="single"
              // A local date with the zone's calendar day: the picker reads
              // Date objects in the browser's zone.
              selected={new Date(wc.year, wc.month - 1, wc.day)}
              defaultMonth={new Date(wc.year, wc.month - 1, 1)}
              weekStartsOn={weekStartsOn}
              onSelect={handleDate}
              autoFocus
            />
          </PopoverContent>
        </Popover>
      </div>

      <SliderPrimitive.Root
        className="tg-scrubber__slider"
        value={[minutes]}
        onValueChange={([m]) =>
          onChange(minutesToInstantInZone(instantUtc, zone, m ?? minutes))
        }
        min={0}
        max={MAX_MINUTE}
        step={STEP}
        // Page Up and Page Down move an hour (Radix would move ten steps).
        onKeyDown={e => {
          if (e.key !== "PageUp" && e.key !== "PageDown") return;
          e.preventDefault();
          const next = Math.min(
            MAX_MINUTE,
            Math.max(0, minutes + (e.key === "PageUp" ? 60 : -60))
          );
          onChange(minutesToInstantInZone(instantUtc, zone, next));
        }}
      >
        <SliderPrimitive.Track className="tg-scrubber__track">
          <span
            className="tg-scrubber__band"
            style={{
              left: pct(workStart),
              width: pct(Math.min(workEnd, MAX_MINUTE) - workStart),
            }}
            aria-hidden="true"
          />
          <SliderPrimitive.Range className="tg-scrubber__range" />
          {isToday && (
            <span
              className="tg-scrubber__now"
              style={{ left: pct(nowMinutes) }}
              aria-hidden="true"
            />
          )}
        </SliderPrimitive.Track>
        <SliderPrimitive.Thumb
          className="tg-scrubber__thumb"
          aria-label={`Time in ${city}`}
          aria-valuetext={`${timeLabel}, ${formatDayInZone(instant, zone)} ${dateLabel}`}
        />
      </SliderPrimitive.Root>

      <div className="tg-scrubber__ticks" aria-hidden="true">
        {ticks.map(t => (
          <span key={t}>{t}</span>
        ))}
      </div>
    </div>
  );
}
