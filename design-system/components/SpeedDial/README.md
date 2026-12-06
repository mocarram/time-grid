# Speed dial

Secondary actions revealed above the menu FAB, each with a visible text label.

**Status:** New to main. Ported from `components/floating-app-drawer.tsx` on the `feat-theme` branch, restyled to the tokens and with labels always shown.

## When to use
App-level actions that are used occasionally: Share View, Settings, Theme, Export, Help. Five items at most.

## Anatomy
`tg-speed-dial` (column) of `tg-speed-dial__item`, each a `tg-speed-dial__label` chip plus a mini FAB. The menu FAB turns into a close (X) button. `tg-scrim-light` sits behind to catch outside taps.

## What you provide
Items as `{ icon, label, onSelect }`. Open state.

## Accessibility
- Menu FAB: `aria-expanded`, `aria-controls` pointing at the dial; dial is `role="menu"`, items `role="menuitem"`.
- Escape closes and returns focus to the menu FAB. Arrow keys move between items.
- Labels are visible, not hover tooltips, so touch users can read them.
- Items stagger in at 50ms each; under reduced motion they appear together with no movement.

## Do / Don't
- Do keep Add Timezone as its own FAB. It is the main action and must not hide behind a menu.
- Don't nest a second menu inside the dial.

## Source
- App: `SpeedDial` in `src/ui/ds/speed-dial.tsx` (Radix DropdownMenu); actions in `src/ui/features/app-menu.tsx`
- Preview: static markup styled by `bundle.css`
