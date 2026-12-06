# Pill

A small rounded label for meta information: country, offset, date, weekday, status.

**Status:** Changed. Replaces several hand-styled chips with fixed variants; adds warning and success pills for DST and sync state.

## Variants
- Default: neutral meta (Bangladesh, Friday, 23rd October).
- `--mono`: offsets and codes (GMT+6, UTC+9). Monospace, accent text.
- `--accent`: relative offset from the reference (-5h, Tomorrow).
- `--warning`: DST changes ("Clocks go back Sun"). NEW.
- `--success`: sync and confirmation ("Synced", "Added").
- `--abbr`: abbreviation marker ("TZ").
- `--micro`: version tags and other tiny labels (10px).

## What you provide
Text, an optional 12px icon, the variant.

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
