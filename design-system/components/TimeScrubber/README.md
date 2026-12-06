# Time scrubber

The slider on the reference card that sets the time of day being compared, in 15-minute steps.

**Status:** Changed. Adds a working-hours band on the track and a "now" tick.

## Anatomy
`tg-scrubber__head` (title and date trigger), `__track`, `__band` (09:00 to 17:00 in the reference zone, `hours-work` at low opacity), `__range` (accent fill up to the thumb), `__now`, `__thumb`, `__ticks` (12 AM, 6 AM, 12 PM, 6 PM, 11:59 PM).

## What you provide
The instant, the reference zone, `onChange(instant)`. The scrubber works in wall-clock minutes of the reference zone; converting to an instant must go through the DST-aware domain function (`setWallClockInZone` on the refactor branch). Do not add minutes to a stored offset.

## Accessibility
- `role="slider"` with `aria-valuetext` reading the time ("2:00 PM, Friday 23rd October"), not the raw minute count.
- Arrow keys move 15 minutes, Page Up and Page Down move 1 hour, Home and End go to the day edges.
- On a DST-change day the day is 23 or 25 hours long. The track still spans midnight to midnight, and a skipped hour is unreachable.

## Do / Don't
- Do show the date next to the slider. Scrubbing past midnight in another zone changes their day.
- Don't animate the thumb while dragging.

## Source
- Current: `components/time-selector.tsx`
- Target: `src/ui/features/time-selector.tsx` on the refactor branch, using `src/domain/time-state/travel.ts`
- Preview: static, hand-written from the current markup and styled by `bundle.css` (there is no React bundle yet)
