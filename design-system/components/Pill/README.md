# Pill

A small rounded label for meta information: country, offset, date, weekday, status.

**Status:** Changed. Replaces several hand-styled chips with one pill, a tone and a size; adds warning, success and danger pills for DST and sync state.

## Variants
Tone (`data-tone`, optional):
- None: neutral meta (Bangladesh, Friday, 23rd October).
- `accent`: relative offset from the reference (-5h, Tomorrow).
- `warning`: DST changes ("Clocks go back Sun").
- `success`: sync and confirmation ("Synced", "Added").
- `danger`: failures ("Sync failed").
- `abbr`: the abbreviation marker ("TZ").

Style and size (classes):
- `tg-pill--mono`: offsets and codes (GMT+6, UTC+9). Monospace (`code-sm`), accent text.
- `tg-pill--sm`: compact padding, for a pill beside a name (the TZ marker).
- `tg-pill--micro`: version tags (`micro`, 10px).

## What you provide
Text, an optional 12px icon (`size-icon-sm`), a tone, a style or size.

## Accessibility
- Never rely on colour alone. The warning pill carries an icon and words.
- Pills are not buttons. If it is clickable, use a Button or Tab.
- Pills reset `letter-spacing` and `text-shadow`, so they stay crisp inside the glowing wordmark.

## Do / Don't
- Do use `--mono` for anything a user might compare digit by digit.
- Don't wrap pill text. If it is too long, it is not a pill.

## Source
- Current: chips in `components/timezone-card.tsx` and `components/add-timezone-dialog.tsx`
- Target: `Pill` component with a `tone` prop
- Preview: static, hand-written from the current markup and styled by `bundle.css` (there is no React bundle yet)
