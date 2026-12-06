# Time range picker

The meeting planner's board: one row per person across the reference zone's day, each hour cell in that person's local time, and a band the user drags to choose a meeting time. Replaces the static hours timeline.

**Status:** New. Built from a prototype the product owner tested (December 2026).

## Anatomy
- `tg-range` sets the sizes every overlay uses: `--range-cell` (hour width), `--range-left` (name column), `--range-row`, `--range-ruler`. Overlays are placed with `calc()` on them, so nothing is measured in script.
- `__names`, a fixed column on a `surface-panel` box (rounded on its outer corners, a small gap before the hours): `__corner`, then a `__who` per person (`__name` with `__person` and `__diff`, `__sub`; `__local` with `__time`, a status Pill and `__date`).
- `__hours`, the only part that scrolls, so its scrollbar runs under the hours alone. Inside, `__board` holds the `__ruler` of `__tick`s in reference-zone hours and a `__row` per person, each a `__track` of `__cell`s, with the overlays on top.
- Cells: `--work`, `--shoulder` (awake), `--off` (a non-working day, hatched), `--night`, `--newday` (local midnight: weekday and date), `--change` (clocks changed since the previous hour, an underline in `warning-text`).
- Overlays: `__overlap` (dashed `overlap`, hours everyone works), `__now` (`accent` line), `__band` (`selection` fill, `selection-edge` border) with `__label` and two `__handle`s.
- `__legend` with `__swatch--*` explains every tone.

## What you provide
The reference zone and day, the people (zone, working hours and days), and the chosen range as two instants. Columns are the reference day's real hours (23 or 25 on clock-change days), so a range is always a pair of instants, never minutes added to an offset.

## Behaviour
- Drag across the hours to choose; drag an edge to resize, the middle to move. Everything snaps to 15 minutes. A click or tap picks that hour.
- With the band focused, ← and → move it 15 minutes (Shift: an hour), Home and End go to the day's edges. On a handle the same keys resize.
- On touch, dragging scrolls the board; a tap picks an hour and the handles resize.

## Accessibility
- The board is a visual summary. Every person's local range and status are text in the name column, and the planner states the chosen time and who is outside their hours above the board.
- The band is a focusable group with a spoken label; the handles are buttons with their time in the label.
- Each tone has a swatch in the legend, and cells show the number, not colour alone.

## Do / Don't
- Do show each person's status (Working, Early, Late, Day off, Night) for the chosen time.
- Don't hard-code 9 to 5: working hours and days are per person.

## Source
- App: `src/ui/features/planner/range-picker.tsx`, on `src/domain/planner/planner.ts`
- Preview: static markup styled by `bundle.css`
