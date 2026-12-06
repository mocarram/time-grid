# Tabs

A row of options where exactly one is selected: dialog tabs and small segmented controls.

**Status:** Changed. The add-timezone dialog's Abbreviations tab is lime today but abbreviation entries are orange everywhere else; the selected tab now takes `data-tone="abbr"` so they match. The 12h / 24h control is new (Settings).

## Anatomy
`tg-tabs` container (control glass) of `tg-tab` buttons. The selected tab (`aria-selected="true"` for tabs, `aria-checked="true"` for radios) takes the accent tint; a `data-tone` on the tab swaps it to that tone, such as `abbr` for the Abbreviations tab. Tabs use `radius-inner` (8px) inside the 12px track so the corners stay concentric, and grow to 40px on touch screens.

## What you provide
Options, the selected value, `onChange`. For panels, the tab-panel ids.

## Accessibility
- Panels: `role="tablist"`, `role="tab"`, `aria-controls`, arrow keys move selection (Radix Tabs).
- Settings-style choices: `role="radiogroup"` with `role="radio"` and `aria-checked`.

## Do / Don't
- Do keep it to two to four options.
- Don't use tabs for actions. Tabs switch views; buttons do things.

## Source
- Current: `components/add-timezone-dialog.tsx:244`
- Target: `components/ui/tabs.tsx` with a `tone` prop
- Preview: static, hand-written from the current markup and styled by `bundle.css` (there is no React bundle yet)
