# TimeGrid revamp plan

**The job:** a remote worker opens TimeGrid and, in a few seconds, sees what time it is for everyone they work with, and picks a meeting time that lands inside everyone's working hours, correctly across daylight saving time, on a laptop or on their phone.

This plan builds on `docs/ASSESSMENT.md` and the design system in `design-system/`. It is phased so each phase ships something usable and leaves the app better than before. No phase rewrites the app from scratch.

## Decisions for you

These change what gets built. My recommendation is first in each.

1. ~~**Base branch.**~~ **Decided (6 Dec 2026): the refactor branch is the base.** It is merged into `claude/stoic-bardeen-pc61fa` and Phase 0 is done.
2. **Accounts and sync.** Keep Kinde sign-in and Redis sync as optional (recommended): the app works fully signed out, and sign-in only adds sync across devices. The alternative is to drop accounts and rely on export/import and share links, which removes a server, a database and a privacy surface.
3. **"Reference" or "Home".** The base zone is called "reference" in the code and tooltips but drawn with a house icon. Pick one word for the UI. I lean towards **Home**, as in "the zone everything is compared against", but either works if used everywhere.
4. **Light theme.** `daylight` exists as a draft in the tokens. Ship it after a design pass (recommended), or drop it and stay dark only.
5. **Working hours.** Default 09:00 to 17:00, Monday to Friday, editable per person (recommended), or a single team-wide setting.

## Target architecture

Keep the refactor branch's layers (`ARCHITECTURE.md` there):

```
src/domain/          pure functions: time maths, overlap, workspace ops, share codec
src/infrastructure/  I/O behind typed clients: storage, sync API, places data
src/application/     Zustand stores and hooks: the only place with state
src/ui/              components: presentational, styled only by design-system tokens
src/schemas/         Zod schemas shared by every boundary
```

### Data model

```ts
Place     = { id, kind: "city" | "abbreviation", name, region?, country, zone /* IANA */, geonameId? }
Person    = { id, name, placeId, workHours: { start: "09:00", end: "17:00" }, workDays: [1,2,3,4,5] }   // Phase 5
Workspace = { id, name, icon, accent, homePlaceId, placeIds: [], people: [] }
TimeState = { instantUtc }   // the one moment everything is shown at
```

**No offsets are stored anywhere.** Every offset, abbreviation and "tomorrow" label is computed from `zone` at `instantUtc` when it is shown. Data saved by `main` (`offset`) and the refactor branch (`offsetMinutes`) is read and the field ignored.

### Time rules

- All time maths lives in `src/domain/timezone` and `src/domain/time-state`. UI code never adds minutes to a date.
- Tests cover known transitions in zones that tend to break naive code:
  - `America/New_York` and `Europe/London` (they change on different dates in March and October/November);
  - `Asia/Kolkata` (+5:30);
  - `Asia/Kathmandu` (+5:45);
  - `Australia/Lord_Howe` (a 30-minute DST shift);
  - `Pacific/Chatham` (+12:45, +13:45 in summer);
  - `America/Sao_Paulo` (Brazil stopped observing DST in 2019).
- Add a property test that converting to a zone and back is stable outside skipped hours.
- The browser's timezone data comes from its own ICU copy, so a country that changes its rules is only correct once users' browsers update. Note this in Help; nothing in the app can fix it.

## APIs after the revamp

| Route | Purpose | Rules |
| --- | --- | --- |
| `/api/auth/[kindeAuth]` | Sign-in (Kinde) | Unchanged. |
| `/api/user-data` | Read and write synced workspaces | Await `isAuthenticated()`; Zod-validate both ways; cap the payload using the existing `LIMITS` (50 workspaces, 50 zones each); revision number with 409 on conflict (already on the refactor branch); per-user rate limit with a Redis counter; no personal data in logs. |
| ~~`/api/cities`~~, ~~`/api/timezone`~~, ~~`/api/location`~~, ~~`/api/ip-timezone`~~ | Removed | Replaced by local data and the browser (below). |

Across all server code: validate environment variables with Zod at startup, connect to Redis lazily on first use, give every outbound client a timeout and a typed `Result`, and make no outbound calls except Kinde and Redis.

### Your own timezone

`Intl.DateTimeFormat().resolvedOptions().timeZone` on the client: instant, private, offline, and it follows the device setting. Pick a display city by matching the zone to the largest place in the bundled data, and let the person change it. If a server-side hint is ever needed (for example, server-rendered share previews), Vercel's `x-vercel-ip-timezone` header is available to functions on all plans, according to Vercel's 2022 changelog. It is not set in local development.

### Place search

- A build script (`scripts/build-places.mjs`) reads GeoNames `cities15000` (about 25,000 places, IANA timezone column) and writes a compact file: name, ASCII name, region, country, zone and population. The existing abbreviation list becomes data alongside it.
- The client loads it when the Add dialog first opens and the service worker caches it, so search is instant, works offline and has no rate limit.
- Matching is accent-insensitive across city, region, country, IANA zone and abbreviation, ranked by population. The region is shown so two Springfields are distinguishable.
- **Size is not measured yet.** If the file is too heavy for phones, split it into shards by first letter, or serve the same search from a server route over the same file.
- **Attribution:** "Place data from GeoNames, CC BY 4.0" in the footer and in Help. Licence per the GeoNames export page; check it before shipping.

## Phases

Each phase lists what ships and how we know it is done.

### Status, December 2026

All phases below are built, tested (unit, integration and Playwright on desktop and mobile Chromium) and on `staging`. Where the build differs from the plan:

- **Phase 2:** the place list keeps places of 100,000 people or more plus capitals and first-level seats (about 7,500, near 100 KB gzipped), not all of GeoNames. `/api/ip-timezone` was removed rather than reduced: the browser's own zone is used, UTC when it will not say.
- **Phase 3:** the service worker is hand-written (about 150 lines) rather than Serwist. Kinde now wraps only the account area, because its provider renders nothing when its config cannot load, which blanked the app offline.
- **Phase 4:** toasts are built on the design system instead of Sonner, to avoid a dependency. The "which zone is Home on start" setting was left out: it would override a reference the user chose, which spec 05 forbids.
- **Phase 5:** "people" are details on a card (name, working hours, working days) rather than a separate list.
- **Hardening:** security headers and CSP, a guarded sync API (session, same origin, streamed size cap, Zod, per-user rate limit), text screening for control and bidirectional characters, and coverage floors at the measured level.

### Phase 0: Stabilise on the refactor branch (done)

- [x] Merge the refactor branch; main's lime commit is superseded (the Add button is the aqua design-system CTA, the old dialog is replaced by the refactor's).
- [x] Tailwind scans `src/`. (Since Tailwind 4, sources are detected automatically.)
- [x] Local zone from the browser first, no request when it is known (spec 05 updated).
- [x] GMT label computed at the instant shown. Still to do: drop `offsetMinutes` from the schema, keeping migration of old data.
- [x] City names truncate with CSS (spec 10 updated).
- [x] CI also runs `npm run ds:check`; a style-guard e2e test (`tests/e2e/styles.spec.ts`) fails on an unstyled build. Pixel screenshot baselines were left out on purpose: fonts render differently between machines, so they flake; computed-style checks catch the same failure.

### Phase 0.5: Latest platform and performance (done)

- [x] Next.js 16 (Turbopack, `proxy.ts`), React 19, Tailwind CSS 4, ESLint 10, Zod 4, Vitest 5, MSW 3, Playwright 1.65 and the rest to latest. TypeScript is 6.0: the lint tooling does not support 7 yet.
- [x] 28 unused production dependencies removed (57 to 29).
- [x] Server-rendered page shell, deferred card rendering while scrubbing, cached Intl formatters, date picker and Add dialog loaded on demand. LCP 3.3 s to 0.91 s; scrubbing p75 about 4x faster. Details and numbers: `ARCHITECTURE.md`, "Rendering and performance".
- Next: move client-side validation to `zod/mini` (about 33 KB gzipped of Zod on the client today), then re-measure.

### Phase 1: Design system in code (done)

- Done: the design system is wired in. `tokens.css` is generated from `design-system/tokens.json` before every dev and build; `app/globals.css` imports it and `bundle.css` into cascade layers; Tailwind loads `design-system/tailwind-preset.ts` through `@config`; and `npm run ds:check` lints the app as well as the system. The Add and Share buttons already use the design-system FAB.
- Map the shadcn variables onto the tokens.
- Build the components in `design-system/components/` with `cva` variants, one shared `tone` prop for meaning (rendered as `data-tone`) and the shared hover, pressed, focus, disabled and touch states: Button, IconButton, Pill, Tabs, GlassSurface, TimezoneCard, TimeScrubber, SearchField, ResultRow, WorkspaceSwitcher, AccountButton, Dialog, Toast, Fab, EmptyState, Skeleton, BrandHeader.
- Done: Inter is self-hosted by `next/font`, and `--font-sans` points at it.
- Fix the items in the design system README's "Changes from the current app": contrast, hover-only colours, abbreviation orange, FAB safe areas, reduced motion.
- Add a lint rule that bans raw palette classes outside `components/ui`, and remove the Tailwind safelist.

**Done when:** no raw palette classes remain in feature code, the contrast check runs in CI, and screenshots of each component match the design-system previews.

### Phase 2: Places and the end of third-party lookups (done)

- Bundled GeoNames places and abbreviation data, client-side search, attribution.
- Delete `/api/cities`, `/api/timezone`, `/api/location`, `/api/ip-timezone` and their hooks.

**Done when:** the app makes no outbound requests except Kinde and Redis, search works with the network off, and abbreviations (PST, CET, IST) and zone names (`Europe/Berlin`) both find results.

### Phase 3: Installable app (PWA) (done)

- `app/manifest.ts` covering:
  - name and short name;
  - `start_url: "/"`, `display: "standalone"`;
  - `background_color` and `theme_color` set to the `bg` token (`#0f172a`), so there is no white flash;
  - PNG icons at 192 and 512, plus a 512 maskable icon;
  - a shortcut to "Add Timezone".
- Redraw the app icon in the system's colours (see `design-system/assets/Logos/README.md`). Add a 180 px `apple-touch-icon.png`, `appleWebApp` metadata and `viewport-fit=cover`, so the safe-area insets work.
- Service worker:
  - Precache the app shell and the places file.
  - Cache fonts.
  - Never cache `/api/user-data`.
  - Show an offline toast.
  - Serwist is the usual choice for Next.js; check its Next 15 support at the time, or write a small worker by hand.
- Install prompts:
  - **Chromium:** keep `beforeinstallprompt` and offer "Install App" in the speed dial.
  - **iOS Safari:** there is no prompt, so show a one-time hint ("Share, then Add to Home Screen").
- Offline: all clock and planner features run offline, and sync waits until the connection returns.

**Done when:** it installs and opens full-screen on a real Android phone and a real iPhone, it works in airplane mode, and Chrome DevTools' Application panel shows no manifest errors.

### Phase 4: The `feat-theme` features, finished (done)

- **Speed dial** with always-visible labels, keyboard support and five real actions.
- **Toasts** through one `notify()` helper; removing a zone shows Undo instead of a confirm dialog.
- **Settings:**
  - 12h or 24h clock;
  - first day of the week;
  - default working hours;
  - which zone is Home on start (device zone or last used).
- **Theme:** Midnight, Daylight (after its design pass) and System.
- **Export and import** of workspaces as a versioned JSON file, validated with Zod on import, alongside share links.
- **Help:** how Home works, what the DST warning means, keyboard shortcuts, data attribution.

**Done when:** nothing in the app says "coming soon".

### Phase 5: Meeting planner (done)

The feature that makes TimeGrid more than a world clock.

- **People:** a name, a place, working hours and working days. A workspace can hold places, people or both.
- **Time range picker** (`design-system/components/TimeRangePicker`): one row per person across the Home day, toned working, awake, day off and night, with the shared working hours outlined. Drag across the hours to choose a time, drag the band or its edges to move or resize it, or use the keys; each row shows that person's local time and whether it is early, late, a day off or night for them.
- **Overlap in the domain layer:** evaluate the chosen day in 15-minute slots at real instants, so DST days are right. Rank slots by:
  1. everyone in working hours;
  2. then the fewest people outside them;
  3. never anyone's night when avoidable.
- **DST warnings:**
  - A pill on any card whose zone changes offset within 7 days of the selected date.
  - In the planner, a warning when a weekly meeting will move for some attendees and not others. Example: the US changes on the second Sunday in March, the EU on the last Sunday, so for a few weeks the gap between New York and Berlin shrinks by an hour.
- **Meeting links:** a share URL holding the instant and the places. Whoever opens it sees the meeting in their own zone first.
- **Calendar file:** export a `.ics` event (RFC 5545), generated on the device.

**Done when:** for a four-zone team, the shared window is correct on both the March and October/November transition days (tests), and a meeting link opened in another zone shows the right local time.

### Later

- Free/busy from Google Calendar or Microsoft 365. This needs OAuth and a privacy review.
- Public holidays per country. The data source and its licence are still to be chosen.
- Reminders ("stand-up in 15 minutes, your time") through the service worker. This needs push notifications set up.

## Testing

| Level | What | Tools |
| --- | --- | --- |
| Domain | DST transition table, odd offsets, overlap maths, share codec round-trips | Vitest, fast-check |
| Infrastructure | Sync API contract, conflict handling, storage migration from `main` | Vitest, MSW, ioredis-mock |
| End to end | Add, search, scrub, share, planner, offline | Playwright |
| Visual | Home and each component, both themes, desktop and phone | Playwright screenshot comparison |
| Accessibility | Each page | axe (already on the refactor branch), plus a keyboard-only pass |
| Contrast | Token pairs | `design-system/scripts/check-contrast.mjs` |
| Devices | Install and offline | A real iPhone and Android phone, by hand, once per release |

## Risks and unknowns

- **Places file size:** not measured yet. It decides between client-side and server-side search.
- **Browser timezone data:** it lags rule changes until browsers update.
- **Serwist and Next 15:** compatibility needs checking at the time of Phase 3.
- **API terms:** the policy notes in the assessment come from search summaries, not the providers' pages. They stop mattering once Phase 2 removes those services.
- **Sync conflicts:** the refactor branch's last-writer-wins-with-409 model is fine for one person on several devices. Shared team workspaces would need a different design and are not planned here.
