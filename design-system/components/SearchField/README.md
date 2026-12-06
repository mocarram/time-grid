# Search field

The large search input at the top of the add-timezone dialog.

**Status:** Changed. Same look; placeholder colour raised to `text-muted` because `text-slate-500` (used today) does not meet 4.5:1 on the dark glass.

## Anatomy
`tg-search` wrapper, `tg-search__icon` (16px, above the input), `tg-search__input` (48px tall, raised glass, typed text in `body`). Its left padding is computed from the icon inset and size, not a fixed number.

## What you provide
A visible or `tg-sr-only` label, the value, an `onChange` that is debounced by the caller (about 150ms for the bundled dataset).

## Accessibility
- A placeholder is not a label. Keep a `<label>` (visually hidden is fine).
- `type="search"`, `autocomplete="off"`.
- When results are a listbox, wire `aria-controls`, `aria-activedescendant` and arrow-key movement (cmdk already does this).

## Do / Don't
- Do say what can be searched: "Search a city, country, zone or abbreviation".
- Don't fire a network request per keystroke. Search runs on the bundled place list.

## Source
- Current: search input in `components/add-timezone-dialog.tsx:271`
- Target: `SearchField` used by the add-timezone dialog
- Preview: static, hand-written from the current markup and styled by `bundle.css` (there is no React bundle yet)
