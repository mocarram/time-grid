# Floating action button

The round buttons fixed to the bottom-right corner: menu, share and add.

**Status:** Changed. Today the cluster sits at `fixed bottom-8 right-8` (`app/page.tsx`) and overlaps the footer on small screens. The design system adds safe-area insets and footer clearance.

## When to use
Only for the three app-level actions. Add Timezone is the CTA (aqua). Share is green. Menu opens the speed dial (see SpeedDial).

## Anatomy
`tg-fab-cluster` (column, bottom-right) holding `tg-fab` buttons, 56px. Modifiers: `--cta`, `--share`, `--menu`, `--mini` (40px).

Use `tg-fab-cluster--fixed` in the app: it offsets by `env(safe-area-inset-*)` so the buttons clear the iPhone home indicator when installed as a PWA.

## What you provide
`aria-label` on every FAB. For the menu FAB, `aria-expanded` and `aria-controls`.

## Accessibility
- Pad the bottom of the page by the cluster height so the last card and the footer are never hidden under it.
- Hover scale (1.1) and icon rotation run at `--duration-base` (300ms) and turn off under `prefers-reduced-motion`.

## Do / Don't
- Don't add a fourth FAB. Put new actions in the speed dial.
- Don't turn the share icon white on hover (`components/share-button.tsx:44-46`). Keep `success-text`.

## Source
- Current: `app/page.tsx` (cluster), `components/add-timezone-dialog.tsx` (add trigger), `components/share-button.tsx`
- Target: a `FabCluster` layout component; each FAB owns only its icon and action
- Preview: static, hand-written from the current markup and styled by `bundle.css` (there is no React bundle yet)
