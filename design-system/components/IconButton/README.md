# Icon button

A square glass button that holds only an icon, used for card actions and toolbar controls.

**Status:** Changed. Same look as today's card actions; adds an always-visible label for assistive tech and a larger hit area on touch.

## When to use
Repeated, well-known actions where a word would crowd the layout: drag handle, set as reference, remove, settings, sign out.

Sizes: `tg-icon-btn--sm` (32px, grows to 40px on coarse pointers), default (40px), `tg-icon-btn--lg` (48px).

## What you provide
- `aria-label` (required). Name the target: "Remove New York", not "Remove".
- `data-tone="danger|accent|success|warning"` for an action with a meaning.
- `data-grab` for drag handles (sets the grab cursor).

## Accessibility
- The label must be in the DOM, not only a `title` tooltip. Tooltips do not show on touch and are not reliably announced.
- The tone shows on hover and on keyboard focus (fill, edge and icon), and at rest on devices without hover, so touch users see it too. Today it is hover-only (`group-hover:text-red-300` and friends in `components/timezone-card.tsx`). At rest on a mouse device the icon is neutral, which keeps rows of cards calm; the icon and its label carry the meaning either way.
- The drag handle also needs a keyboard path (dnd-kit's keyboard sensor) and an announcement.

## Do / Don't
- Do keep three or fewer on a card.
- Don't use an icon button for an action that has no widely understood icon. Use a text button.

## Source
- Current: action buttons in `components/timezone-card.tsx`
- Target: `IconButton` in `components/ui/`, with a required `label` prop
- Preview: static, hand-written from the current markup and styled by `bundle.css` (there is no React bundle yet)
