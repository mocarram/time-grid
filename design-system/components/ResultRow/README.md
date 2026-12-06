# Result row

One search result in the add-timezone dialog: a place, an already-added place, or a zone abbreviation.

**Status:** Changed. Abbreviation rows lose the orange left border and the odd `bg-lime-400/2` / `text-red-300` offset chip; they use `abbr-text` for the code and a normal mono pill for the offset.

## Anatomy
`tg-row-item` on raised glass: `__title` (city), `__sub` (country and IANA zone), a trailing pill (offset, or "Added"). Abbreviation rows lead with `__code` (JST) in `abbr-text`. An already-added row (`aria-disabled="true"`) keeps full opacity: its title goes to `text-muted`, it ignores hover, and the "Added" pill stays readable.

## What you provide
The result, whether it is already in the workspace, `onSelect`.

## Accessibility
- Already-added rows are `aria-disabled="true"` and say "Added" in words.
- Rows are options in a listbox (cmdk). Enter adds, arrow keys move.
- The IANA zone name is shown so people can tell two Springfields apart.

## Do / Don't
- Do show the offset at the chosen time, which may differ from today's offset across a DST change.
- Don't list the same zone twice under different city spellings.

## Source
- Current: result lists in `components/add-timezone-dialog.tsx` (around lines 340 and 443)
- Target: `ResultRow` in the add-timezone dialog
- Preview: static, hand-written from the current markup and styled by `bundle.css` (there is no React bundle yet)
