# Skeleton

Grey placeholder shapes shown while a card's data loads.

**Status:** Existing (`components/loader/TimeGridSkeleton.tsx`), restyled to the `skeleton` token, with reduced-motion support.

## Anatomy
`tg-skeleton` blocks in the shape of the real content: icon dot, name, time, pills, all inside card glass.

## Accessibility
- The container has `aria-busy="true"` and a visually hidden "Loading".
- The pulse stops under `prefers-reduced-motion`.

## Do / Don't
- Do match the real layout so nothing jumps when content arrives.
- Don't show a skeleton for under about 200ms of loading. Flashing is worse than waiting.

## Source
- App: `src/ui/features/skeleton.tsx`
- Preview: static markup styled by `bundle.css`
