# Timezone card

One place's local time, date and offset, compared to the reference; the reference card also holds the time scrubber.

**Status:** Changed. The main fixes:
- DST-correct times (computed from the IANA zone at the chosen instant, never a stored offset).
- A DST warning pill when clocks change within 7 days.
- Full city names with CSS ellipsis instead of cutting at 10 characters in JS.
- The abbreviation card marked with an orange TZ pill instead of a left border.

## Anatomy
`tg-tz-card` on card glass. `__head` holds `__place` (icon + `__name`) and `__actions` (icon buttons). `__time` uses `time-xl` (36px, weight 100, tabular numbers). `__meta` is a wrap of pills: relative offset, country, zone abbreviation or `GMT+x`, weekday, and any warning.
Modifiers: `--reference` (accent border and glow), `--dragging`, `--abbr` (mono name in `abbr-text`, clock icon in `abbr`, compact TZ pill). The card itself has no hover state, because it is not clickable; its actions are.

## What you provide
- The place (city, country, IANA zone), or an abbreviation entry.
- The shared instant and the reference zone. Everything shown is derived from these three. Nothing about the offset is stored.
- Handlers: set as reference, remove, drag.

## Accessibility
- The card is an `<article>` labelled by the city.
- The time is text, not an image. Screen readers read "9:00 AM".
- Relative offsets read in full for assistive tech ("5 hours behind Dhaka"), even though the pill shows "-5h".
- The DST warning pill has an icon and words, never colour alone.

## Do / Don't
- Do compute "Tomorrow" and "Yesterday" by comparing calendar dates in each zone, not by adding hours.
- Don't show seconds. The app compares meeting times, not stopwatch time.

## Source
- Current: `components/timezone-card.tsx`, `components/sortable-timezone-card.tsx`
- Target: the refactor branch's card, reading from `src/domain/timezone/offset.ts`
- Preview: static, hand-written from the current markup and styled by `bundle.css` (there is no React bundle yet)
