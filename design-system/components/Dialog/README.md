# Dialog

A modal on overlay glass for focused tasks and confirmations.

**Status:** Existing (shadcn Dialog and AlertDialog), restyled. Adds a danger tone for destructive confirms.

## Anatomy
`tg-dialog` on `tg-glass-overlay`: `__title` (icon + title), `__body`, `__foot` (actions, right-aligned, Cancel first). The page behind is dimmed by `scrim`. `data-tone="danger"` on the dialog turns the title icon red; its confirm button is `tg-btn--tinted` with the same tone.

## What you provide
Title, body, actions. For destructive actions, name the thing and what goes with it ("Delete Product team and its 4 timezones?").

## Accessibility
- Destructive confirms use `role="alertdialog"` (Radix AlertDialog), with focus starting on Cancel.
- Focus is trapped and returns to the trigger on close. Escape closes.
- On phones, large dialogs become bottom sheets with the same content.

## Do / Don't
- Do say plainly when something cannot be undone, and what else it affects (other signed-in devices).
- Don't confirm things that are easy to undo. Use a toast with Undo instead.

## Source
- Current: `components/ui/dialog.tsx`, `components/ui/alert-dialog.tsx`, the add/create/manage dialogs
- Target: same primitives with token classes
- Preview: static, hand-written from the current markup and styled by `bundle.css` (there is no React bundle yet)
