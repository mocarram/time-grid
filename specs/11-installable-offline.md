# 11 — Installable and offline

## Purpose

TimeGrid installs as an app (Android, desktop Chromium, iOS "Add to Home
Screen") and its clocks, search and planner work with no connection. Only
sign-in and cloud sync need the network, and sync catches up on its own.

## Pieces

- `app/manifest.ts`: name, `display: standalone`, `start_url` and `scope` "/",
  midnight `bg` as background and theme colour, PNG icons (192, 512, 512
  maskable), an "Add timezone" shortcut (`/?action=add`).
- `public/sw.js`, registered after load in production as
  `/sw.js?v=<build>&p=<places url>`:
  - the page shell "/" network-first, falling back to the cache (after 4 s on a
    slow connection);
  - build files, icons and the place list cache-first;
  - `/api/*` never handled or cached.
- Icons are rendered from `design-system/assets/Logos` by `scripts/build-icons.mjs`.
- Kinde wraps only the account area, so a failed sign-in config (offline, or
  Kinde down) never blanks the page.

## Invariants

- I1. Only same-origin GET responses with status 200 are cached.
- I2. Nothing under `/api/` is cached, so user data and sessions never are.
- I3. A new build is a new worker URL; its install drops the previous page
  cache. Build files are content-hashed, and the asset cache keeps at most 300.
- I4. The worker caches only paths matching `/_next/static/…` from the page's
  list; anything else in a message is ignored.
- I5. A sync attempted offline waits and runs when the connection returns.

## Acceptance scenarios

```gherkin
Scenario: The manifest is valid and its icons load
  When the browser reads the linked manifest
  Then it names TimeGrid, standalone, start_url "/", theme colour #0f172a
  And every icon it lists loads as a PNG, one of them maskable

Scenario: Reload offline
  Given the app was opened once online
  When the connection drops and the page reloads
  Then the header, the reference card and the slider render

Scenario: Search and add offline
  Given the app was opened once online
  When the user searches "nairobi" offline and adds it
  Then Nairobi appears in the grid

Scenario: The Add shortcut opens the dialog
  When the app opens at /?action=add
  Then the Add Timezone dialog is open and the URL is "/"

Scenario: Sign-in config cannot load (fallback)
  Given /api/auth/setup fails
  Then the clock, cards and search still render
  And only the account area is empty

Scenario: Offline save waits for the connection (offline)
  Given a signed-in user edits a workspace offline
  Then the account area says "Offline: changes sync when you're back"
  When the connection returns
  Then the save is sent without another edit

Scenario: API responses are never cached (negative)
  Then the worker ignores every request under /api/

Scenario: A crafted cache message is ignored (negative)
  When a page posts { type: "cache-assets", urls: ["https://evil.example/x", "/api/user-data"] }
  Then nothing is fetched or cached

Scenario: Slow connection (timeout)
  Given the network takes over 4 seconds to answer a navigation
  Then the cached shell is shown, and the network copy refreshes the cache
```
