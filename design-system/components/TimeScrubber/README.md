# Time scrubber

The slider on the reference card that sets the time of day being compared, in 15-minute steps.

**Status:** Changed. Adds a working-hours band on the track and a "now" tick.

## Anatomy
`tg-scrubber__head` (title and date trigger), `__slider` (the slider root in the app), `__track`, `__band` (09:00 to 17:00 in the reference zone, `hours-work` at low opacity), `__range` (accent fill up to the thumb), `__now`, `__thumb`, `__ticks` (12 AM, 6 AM, 12 PM, 6 PM, 11:59 PM).

## What you provide
The instant, the reference zone, `onChange(instant)`. The scrubber works in wall-clock minutes of the reference zone; converting to an instant must go through the DST-aware domain function (`minutesToInstantInZone` in `src/domain/time-state/travel.ts`). Do not add minutes to a stored offset.

## Accessibility
- `role="slider"` with `aria-valuetext` reading the time ("2:00 PM, Friday 23rd October"), not the raw minute count.
- Arrow keys move 15 minutes, Page Up and Page Down move 1 hour, Home and End go to the day edges.
- The date trigger opens a calendar (`tg-calendar`, react-day-picker) in a popover. Its selected day is the reference zone's calendar day, built as a local `Date` because the picker reads dates in the browser's zone.
- On a DST-change day the day is 23 or 25 hours long. The track still spans midnight to midnight, and a skipped hour is unreachable.

## Do / Don't
- Do show the date next to the slider. Scrubbing past midnight in another zone changes their day.
- Don't animate the thumb while dragging.

## Source
- App: `src/ui/features/time-selector.tsx` (Radix Slider), calendar in `src/ui/ds/calendar.tsx`, maths in `src/domain/time-state/travel.ts`
- Preview: static markup styled by `bundle.css`; `tg-scrubber__thumb--placed` positions the thumb there, where no slider library does
