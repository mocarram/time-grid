# TimeGrid assessment

Date: 6 December 2026. Branches read: `main` (9e2e688), `staging` (same commits as main), `feat-theme` (484559a), `claude/refactor-app-testing-jdXc8` (8bbc7ce).

How this was checked: I read the code on each branch, ran both `main` and the refactor branch locally (`npm ci`, build, `next start`, Playwright screenshots on desktop and phone sizes), ran the refactor branch's typecheck, lint, tests and spec check, reproduced the DST problem with a script, and measured colour contrast with `design-system/scripts/check-contrast.mjs`. Third-party API terms come from web search summaries of the providers' pages, because this sandbox could not open those pages directly. Treat that table as needing a check against the live pages.

## Summary

1. **The core promise is broken across daylight saving time.** `main` stores each zone's UTC offset at the moment you add it and reuses it forever, so any comparison that crosses a DST change is off by an hour. For a remote team that is the one thing the app must get right.
2. **The look is good and worth keeping.** Navy glass, ultra-thin clock faces and a bright Add button are distinctive (the design system moves that button from lime to aqua, so lime can mean working hours). Their implementation is inconsistent: raw Tailwind colours everywhere, some text below WCAG contrast, hover-only meaning, no reduced-motion handling.
3. **The API layer breaks the terms of the free services it uses.** City search calls Nominatim on every keystroke, server routes call BigDataCloud's client-only endpoint, and IP lookup uses a non-commercial, HTTP-only service. None of this is needed: a bundled city dataset and the browser's own timezone replace all of it.
4. **The refactor branch already fixes most of the architecture**, with DST-correct domain code and 168 passing tests, but it was never wired up correctly. Its production build renders unstyled, and its IP fallback returns UTC. Both fixes are small.
5. **It is not installable yet.** The manifest exists, but its icons are SVG only, it has no service worker, and the splash colour is white.

## Branches

| Branch | What it adds | State |
| --- | --- | --- |
| `main` | The live app. Lime Add button (latest commit). | Builds. 385 kB first-load JS on `/`. No tests. |
| `staging` | Nothing beyond `main`. | Same commits. |
| `feat-theme` | A speed-dial drawer (`components/floating-app-drawer.tsx`) and sonner toasts for actions. | Two commits ahead of an older `main`; lacks the lime commit. Settings, Theme and Export only show "coming soon" toasts; Help shows a welcome toast. |
| `claude/refactor-app-testing-jdXc8` | A layered rewrite: domain, infrastructure, application (Zustand), UI; Zod schemas; specs; Vitest, MSW, fast-check, Playwright. | Two commits on top of `fc82f3e`, 139 files changed. Lacks main's lime commit. Typecheck, lint, 168 tests and spec check pass. 227 kB first-load JS on `/`. Three integration bugs (below). |

## Correctness: time and DST

### Stored offsets (main)

`lib/timezone-utils.ts` converts times with:

```ts
convertTime(baseTime, fromOffset, toOffset) => addMinutes(baseTime, toOffset - fromOffset)
```

The offsets come from `getTimezoneOffset(tz)`, which measures the offset **now**. They are saved with each timezone in `localStorage` and in synced data, and `app/page.tsx` passes them back in for every render.

Reproduction (`Intl` as ground truth, offsets saved on 6 December 2026: Dhaka +360, New York -300):

| Dhaka time | New York, correct | New York, main |
| --- | --- | --- |
| 9:00 AM, 6 Dec 2026 | Sat 5 Dec, 10:00 PM | Sat 5 Dec, 10:00 PM |
| 9:00 AM, 15 Jul 2027 | Wed 14 Jul, **11:00 PM** | Wed 14 Jul, **10:00 PM** |

Every pair of zones where one or both observe DST shows this error for part of the year. It also affects:
- **Share links:** `hooks/use-url-state.ts` recomputes offsets for the current moment, not the shared moment.
- **The GMT label on each card:** it shows the stored offset.

### Refactor branch

`src/domain/timezone/offset.ts` computes offsets at the instant with `Intl.DateTimeFormat#formatToParts`, and `src/domain/time-state/travel.ts` handles skipped and repeated hours. Times are correct. One leftover: `src/ui/features/timezone-card.tsx:49` still formats the GMT label from the stored `offsetMinutes`, so the label goes stale after a DST change while the time beside it is right.

## Architecture

### main

- `app/page.tsx` is a 797-line client component that holds the timer, URL parsing, workspace logic, duplicate checks, drag and drop and layout.
- State lives in four hooks that each read and write `localStorage` or the network on their own (`use-workspaces`, `use-url-state`, `use-auth-sync`, `use-ip-timezone`).
- Types store `offset: number` on every timezone (`types/timezone.ts`).
- Dead code: `app/api/location/route.ts` and `hooks/use-geolocation.ts` are not used by any page or component.
- No tests, no schema validation at API boundaries.

### Refactor branch

The structure is right and documented in `ARCHITECTURE.md`: pure domain functions, I/O behind typed clients with Zod validation, state only in stores, presentational UI. Sync has revisions and returns 409 on conflict. The share format is versioned. Specs are checked by a script. This is a good base to keep building on.

Its three integration bugs:

1. **Unstyled in production.** `tailwind.config.ts` scans `pages`, `components` and `app`, but the UI moved to `src/ui`. Tailwind never sees those classes. Adding `"./src/**/*.{js,ts,jsx,tsx,mdx}"` to `content` restores the design (checked by rebuilding and screenshotting). The unit tests stayed green throughout, which is why a visual check belongs in CI.
2. **UTC when IP lookup fails.** `app/api/ip-timezone/route.ts` falls back to an `x-timezone` request header that no client code sends, so any failure (local development, a rate limit, a provider outage) returns `UTC`. `app/page.tsx` then skips setting a reference zone. The browser already knows the right answer: `Intl.DateTimeFormat().resolvedOptions().timeZone`.
3. **Stale GMT label**, described above. The card also still truncates city names to 10 characters in JavaScript.

## Third-party APIs (main)

| Call | Where | Terms, per search summaries | Problem |
| --- | --- | --- | --- |
| Nominatim `/search` | `app/api/cities/route.ts`, fired 300 ms after each keystroke | 1 request per second; autocomplete is not allowed; an identifying User-Agent is required | Search-as-you-type is the forbidden use. UA is the generic `WorldClock/1.0`. All users share the server's IP, so the 1/s limit is shared too. |
| Nominatim `/reverse` | `app/api/timezone/route.ts` (fallback) | Same policy | Same shared limit. |
| BigDataCloud `reverse-geocode-client` | `app/api/timezone/route.ts`, `app/api/location/route.ts` | Free endpoint is for client-side calls only; relaying coordinates to a server is not allowed; abuse leads to an IP ban | Called from the server, the use the policy forbids. |
| ip-api.com | `app/api/ip-timezone/route.ts` | Free endpoint: HTTP only, 45 requests per minute, non-commercial use | Fine for a hobby project; blocks any commercial use. |
| ipapi.co | `app/api/ip-timezone/route.ts` | Could not confirm its free limits from search results | Unknown limits. |

All of this can go:

- **Your own timezone:** the browser's `Intl` API gives the IANA zone with no network call. On Vercel, the `x-vercel-ip-timezone` and `x-vercel-ip-city` request headers are available as a server-side hint (not set in local development).
- **Search:** the GeoNames `cities15000` extract, about 25,000 places with an IANA timezone column, licensed CC BY 4.0. It needs attribution. Searching it locally is instant, works offline and has no rate limit.

## Security and robustness

- **Broken auth guard (main).** `app/api/user-data/route.ts` checks `if (!isAuthenticated())`, but in Kinde 2.8.1 `isAuthenticated()` returns a Promise, which is always truthy, so the check never fires. Data stays scoped because the middleware and the `getUser()` null check still run, so this is a broken guard rather than a leak. The refactor branch awaits it.
- **Eager Redis connection.** `lib/redis.ts` connects when the module is imported; `next build` on main logs a refused connection. Connect lazily, on first use.
- **No limits** on payload size or request rate for `/api/user-data` on main. The refactor branch adds Zod validation and size limits.

## Design and accessibility (main)

- **Colours:** raw Tailwind palette classes in every component; `gray-*` and `slate-*` mixed; workspace colours kept alive by a Tailwind safelist.
- **Contrast:** hint and placeholder text in `text-slate-500` measures about 2.84:1 on the input glass and 3.58:1 on a card (4.5:1 needed). The Add button's hover turns its icon white on lime, about 1.31:1.
- **Hover-only cues:** the drawer labels on `feat-theme` only appear on hover, so touch users cannot read what the buttons do. Card action colours are also hover-only; that is less serious, because the icons carry the meaning, but touch users never get the cue.
- **Inconsistent abbreviation colour:** the Abbreviations tab is lime, while abbreviation entries are orange with a thick left border.
- **Truncation:** city names are cut at 10 characters in JavaScript (`components/timezone-card.tsx:102`).
- **Layout on phones:** the FAB cluster covers the footer on small screens and does not respect safe areas.
- **Motion:** there is no `prefers-reduced-motion` handling.

The design system in `design-system/` keeps the look and fixes each of these. See its README, "Changes from the current app".

## PWA readiness

- `public/manifest.json` exists, but all icons are SVG. Install prompts and home screens expect PNG at 192 and 512 px, plus a maskable icon.
- `app/layout.tsx` points `apple-touch-icon` at an SVG. I believe iOS needs a PNG there; verify on a device.
- There is no service worker, so the app does not work offline and Chromium will not offer install.
- `background_color` is `#ffffff`, so the splash screen flashes white before the navy app.
- The icons are black and grey, unrelated to the navy UI.

## Performance

`next build` first-load JS for `/`: 385 kB on main, 227 kB on the refactor branch (Next.js 15.3.4, both measured here). I did not measure runtime performance.

## What is good and should stay

- The visual identity.
- Workspaces as a concept: Personal, team, travel.
- Abbreviation search (PST, CET): people think in those.
- Drag to reorder, share links, optional sign-in to sync.
- On the refactor branch: the layering, the domain code and the test pipeline.
