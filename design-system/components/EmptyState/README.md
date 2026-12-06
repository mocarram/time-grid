# Empty state

What a workspace shows when it has no timezones besides the reference.

**Status:** New. Main always shows at least the local card and nothing else, with no hint of what to do next.

## Anatomy
`tg-empty`: a large muted icon (`size-icon-xl`), one or two lines of `__copy` in `lead`, and the CTA.

## What you provide
The message and the action. Keep the message about the user's goal ("see everyone's time at a glance"), not the app.

## Accessibility
- The CTA here is the same action as the Add FAB. Both are fine; they do the same thing.
- The icon is decorative.

## Do / Don't
- Do offer one action.
- Don't show an empty state while data is still loading. Use Skeleton.

## Source
- Target: `EmptyState` component on the home screen and in empty workspaces
- Preview: static, hand-written from the current markup and styled by `bundle.css` (there is no React bundle yet)
