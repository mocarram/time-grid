# Account button

The header control for signing in and showing cloud sync state.

**Status:** Changed. Adds a visible sync state (synced, changes waiting, sync failed) next to the name.

## Anatomy
- **Signed out:** a trigger with an accent-tone tile, "Sign In", "Sync across devices", and a cloud icon.
- **Signed in:** a static trigger (`tg-trigger--static`, not clickable) with a success-tone tile, the name, and the sync state in words. Then a sync icon button carrying a `tg-status-dot`, and a sign-out icon button with the danger tone.
- **Status dot** (`data-state`):
  - none: synced, `success`;
  - `pending`: changes waiting to sync, `warning`;
  - `error`: sync failed, `danger`.

  The dot is always repeated in words, in the trigger's second line and in the button's label.

## What you provide
The user (name only; no email in the UI), sync status and last-synced time, `onSignIn`, `onSync`, `onSignOut`.

## Accessibility
- The status dot is backed by text ("Synced 2 minutes ago", "Offline").
- Sign out asks for confirmation only if there are unsynced changes.
- Relative times update at most once a minute and are not announced live.

## Do / Don't
- Do keep the app fully usable signed out. Sign-in only adds sync.
- Don't show the email address in the header.

## Source
- Current: `components/auth-button.tsx`, `hooks/use-auth-sync.ts`
- Target: `src/ui/features/auth-button.tsx` on the refactor branch
- Preview: static, hand-written from the current markup and styled by `bundle.css` (there is no React bundle yet)
