# Icon tile

A rounded square holding one icon on a tinted fill: a workspace's identity, or the meaning of a row, toast or account state.

**Status:** Changed. Formalises the 20% fill / 30% border / 300-shade icon formula already in `lib/workspace-utils.ts`, and separates workspace identity from meaning.

## Two kinds of colour
**Workspace hue** (the user's pick): `data-accent="blue|green|purple|orange|pink|cyan|yellow|red"` gives fill = `ws-<hue>` at 20%, border = `ws-<hue>` at 30%, icon = `ws-<hue>-text`. Implemented with `color-mix()` so the eight hues need no extra tokens.

**Tone** (meaning): `data-tone="accent|success|warning|danger|abbr"` uses the tone's tint, edge and text tokens. Use it for signed in (success), sign in (accent), offline (warning), Create Workspace (success), the reference badge (accent).

Never mix them: a green workspace tile does not mean success, and a success tile is not a workspace.

Modifiers: `tg-icon-tile--lg` (more padding, for the brand mark), `tg-icon-tile--round` (the reference badge).

## What you provide
An icon, and either a workspace hue or a tone. Size via the icon class (`tg-icon`, `--lg`, `--xl`).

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
