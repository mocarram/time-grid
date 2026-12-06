# Button

Text buttons in four kinds: the aqua CTA, glass (default), tinted (tone colour) and ghost.

**Status:** Changed. Replaces the shadcn button and hand-written class strings with one set of variants.

## When to use
- **CTA** (`tg-btn--cta`): the single primary action on screen. In TimeGrid that is "Add Timezone". One per view.
- **Glass** (`tg-btn`): neutral actions. Cancel, Reset to Current Time.
- **Tinted** (`tg-btn--tinted` + `data-tone="accent|success|warning|danger"`): an action whose meaning is its colour. Save to Cloud, Create Workspace, Remove. Also a control that shows a value in the accent, such as the date trigger on the scrubber.
- **Ghost** (`tg-btn--ghost`): low-emphasis dismissals. "Not Now".

Sizes: `tg-btn--sm` (32px), default (40px), `tg-btn--lg` (48px).

## What you provide
`variant`, `size`, `tone`, an optional leading icon (16px Lucide), the label, `disabled`. A glass button with a `tone` stays neutral at rest and takes the tone on hover.

Hover, pressed, focus and disabled come from the shared interaction states (see the design system README), so a button never defines its own hover colour. The CTA is the one exception: its hover is `cta-hover`.

## Accessibility
- Labels in Title Case, verb first ("Add Timezone", "Save to Cloud"). Short words such as to, of and in stay lowercase.
- `disabled` uses `text-disabled` on `surface-control`; it is deliberately below 4.5:1 because WCAG exempts disabled controls. Do not use the disabled style for anything the user still needs to read.
- Focus ring: 2px `focus-ring` outline, 2px offset. Never remove it.

## Do / Don't
- Do keep the CTA text `on-cta` (near-black) in every state. Today the hover turns it white on lime (`components/add-timezone-dialog.tsx:222`), which fails contrast. The CTA itself is now aqua; lime is reserved for working hours.
- Don't put two CTAs side by side. Make the second one glass.
- Don't colour a button just to decorate it. Tinted means something.

## Source
- App: `Button` in `src/ui/ds/button.tsx`
- Preview: static markup styled by `bundle.css`
