# Hours timeline

A grid of 24 hours per person, coloured by working, awake and night hours, with the hours everyone shares outlined.

**Status:** New. This is the core of the meeting planner (Phase 5 of the plan). It answers the question the app exists for: when can we all meet?

## Anatomy
`tg-hours` grid: a 148px name column plus 24 hour columns in the reference zone. Rows: `__who` (`__city`, `__local` time), then 24 `__cell`s showing that person's local hour, toned `--work` (`hours-work`, numbers in `on-hours-work`), `--shoulder` (awake, `hours-shoulder`) or `--night`. `__overlap` outlines the shared working hours; `__cursor` marks the scrubber time. `__legend` explains the four swatches.

## What you provide
- People or places: IANA zone, working hours (default 09:00 to 17:00), optional weekend days.
- The reference zone and the day. Each cell's local hour is computed from the real instant of that column, so DST days come out right.

## Accessibility
- The visual grid is a summary. Provide the same answer as text above it ("Shared working hours: 2 to 5 PM in Dhaka") and as a table for screen readers.
- Cells show the number, not colour alone. The legend names each tone.
- On narrow screens, scroll horizontally inside the card with the name column sticky, rather than shrinking cells below 24px.

## Do / Don't
- Do say "No shared working hours" plainly and show the least-bad hour.
- Don't hard-code 9 to 5. Working hours are per person.

## Source
- Target: new `src/domain/planner/` (overlap maths) and `src/ui/features/hours-timeline.tsx`
- Preview: static, hand-written from the current markup and styled by `bundle.css` (there is no React bundle yet)
