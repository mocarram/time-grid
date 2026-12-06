# Toast

A brief message in the corner confirming an action or reporting a problem.

**Status:** Existing on `feat-theme` (sonner), restyled. Main has the sonner wrapper but uses it little.

## Anatomy
`tg-toast` on overlay glass: an Icon tile with a `data-tone` (never a workspace hue), `__title`, `__desc`, optional action.

## What you provide
Title, optional description, tone (success, warning, danger, or none for neutral), optional action such as Undo.

## Accessibility
- Toasts live in an `aria-live="polite"` region; errors use `assertive`.
- Anything with an action stays at least 6 seconds and pauses on hover and focus.
- Never put the only copy of important information in a toast.

## Do / Don't
- Do confirm copies and saves ("Share link copied").
- Do report offline and sync failures, and say what happens next.
- Don't toast every keystroke or every successful background sync.

## Source
- Current: `components/ui/sonner.tsx`; usage on `feat-theme` in `app/page.tsx` and `components/share-button.tsx`
- Target: a small `notify()` wrapper over sonner with these four tones
- Preview: static, hand-written from the current markup and styled by `bundle.css` (there is no React bundle yet)
