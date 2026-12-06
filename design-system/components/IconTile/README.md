# Icon tile

A rounded square holding one icon on a tinted fill, used for workspace identity and dialog headers.

**Status:** Changed. Formalises the 20% fill / 30% border / 300-shade icon formula already in `lib/workspace-utils.ts`.

## Tint formula
`data-accent="blue|green|purple|orange|pink|cyan|yellow|red"` gives fill = `ws-<hue>` at 20%, border = `ws-<hue>` at 30%, icon = `ws-<hue>-text`. Implemented with `color-mix()` so the eight hues need no extra tokens.

## What you provide
An icon and an accent. Size via the icon class (`tg-icon`, `--lg`, `--xl`).

## Accessibility
- Decorative: the icon is `aria-hidden`. The workspace name next to it carries the meaning.
- Each `ws-*-text` is checked at 3:1 or better against its own tint (non-text contrast).

## Do / Don't
- Do keep the eight hues. Users already picked them for their workspaces.
- Don't use the tile as a button by itself. Wrap the row.

## Source
- Current: `WORKSPACE_COLORS`, `WORKSPACE_ICONS` in `lib/workspace-utils.ts`
- Target: `IconTile` component; the Tailwind safelist for workspace colours goes away
- Preview: static, hand-written from the current markup and styled by `bundle.css` (there is no React bundle yet)
