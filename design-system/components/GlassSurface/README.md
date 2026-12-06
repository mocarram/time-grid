# Glass surface

The five translucent layers every TimeGrid surface is built from: card, raised, control, overlay and chip.

**Status:** Changed. Consolidates `.glass`, `.glass-card`, `.glass-button` and `.glass-input` from `app/globals.css` into named levels with fixed fill, border and blur.

## When to use
- **Card** (`tg-glass-card`): top-level content blocks. Timezone cards, the hours timeline.
- **Raised** (`tg-glass-raised`): rows and tiles inside a card or overlay.
- **Control** (`tg-glass-control`): anything clickable that is not the CTA. Buttons, inputs, triggers.
- **Overlay** (`tg-glass-overlay`): menus, dialogs, toasts, popovers. More opaque so text stays readable over busy content.
- **Chip** (`tg-pill`): meta pills. Lightest blur.

## Anatomy
Each level is three tokens: `surface-*` fill, `border-*` 1px edge, `blur-*` backdrop blur. Cards add `shadow-card`.

## Rules
- Do not stack more than two glass levels. Card then control is fine; card, raised, control, chip is mud.
- Never invent a new alpha. If a level does not fit, the layout is wrong, not the token.
- Translucency needs the page ground behind it. On a plain colour, glass looks like a grey box.
- Daylight (draft): white cannot get whiter, so levels separate the other way. Cards are slightly translucent, raised surfaces are a faint navy well, controls are crisp white, overlays are white with a shadow.
- Hover and pressed are not surfaces: they are the `state-hover` and `state-press` layers painted over a control's own fill.

## Accessibility
`text-muted` is checked against the composited card, control, pill and overlay row (see `scripts/check-contrast.mjs`). Ratios assume a flat ground; real glass over the gradient can shift a few hundredths, so treat anything within 0.3 of 4.5:1 as needing a manual check.

## Source
- Current: `app/globals.css` (`.glass`, `.glass-card`, `.glass-button`, `.glass-input`)
- Target: tokens in `design-system/tokens.json`, classes in `components/bundle.css`
- Preview: static, hand-written from the current markup and styled by `bundle.css` (there is no React bundle yet)
