# TimeGrid

A world clock and meeting planner for teams across timezones: workspaces,
time travel with DST handled for you, offline place search, a meeting planner,
shareable links, and an installable app that works offline.

```bash
npm install
npm run dev
```

The app builds and runs without any environment variables; sign-in and cloud
sync are then left out. To turn them on, copy `.env.local.example` to
`.env.local` (or set the same variables on your host) and fill in Kinde and
Redis credentials before building: the home page reads them at build time.
Kinde needs `KINDE_ISSUER_URL`, `KINDE_CLIENT_ID`, `KINDE_CLIENT_SECRET` and
`KINDE_SITE_URL`.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Next.js dev server |
| `npm run build` | Production build |
| `npm run start` | Production server |
| `npm run typecheck` | Strict TypeScript |
| `npm run lint` | ESLint, zero warnings |
| `npm run test` | Vitest unit + integration |
| `npm run test:cov` | Tests with coverage thresholds |
| `npm run test:e2e` | Playwright end-to-end |
| `npm run specs:check` | Spec coverage smoke check |
| `npm run ds:check` | Design-system CSS lint and colour-contrast check |
| `npm run ds:previews` | Rebuild the design-system preview pages |
| `npm run data:places -- <dir>` | Rebuild the place list from GeoNames files |
| `npm run icons` | Render app icons from `design-system/assets/Logos` |
| `npm run verify` | typecheck + lint + tests + specs + design system |

`npm run dev` and `npm run build` first generate `design-system/tokens.css`
from `design-system/tokens.json`.

`package.json` overrides let the React, import and jsx-a11y plugins that
`eslint-config-next` brings use ESLint 10: their latest releases declare
ESLint 9 at most. The rules Next turns on run fine on ESLint 10, but
`import/order` and the React spacing rules (`jsx-equals-spacing`,
`jsx-tag-spacing`, `jsx-curly-spacing`, `jsx-one-expression-per-line`) crash
on it, so leave those off until the plugins catch up.

## Architecture

See [`ARCHITECTURE.md`](./ARCHITECTURE.md) for a tour of the layers.

```
app/                  Next.js routes and API handlers (thin)
src/
  domain/             Pure TypeScript: timezone math, places search, planner, sharing, backups
  schemas/            Zod schemas — single source of truth
  application/        Zustand stores, app-level hooks, sync engine
  infrastructure/     localStorage, Redis, place loader, request guards, logger
  ui/ds/              Design-system React components (Radix for behaviour)
  ui/features/        App-specific React components
  config/             Constants, limits, palette
  data/               Static data: abbreviations, generated GeoNames tables (see its README)
design-system/        Tokens, component CSS, guidelines and previews (see its README)
specs/                Behavioral contract — Gherkin scenarios
tests/                Unit, integration, and end-to-end tests
docs/                 Assessment and revamp plan
```

## Specs

Every feature has a markdown spec under `specs/` written in Gherkin form.
Tests are named after the scenarios; `npm run specs:check` ensures every spec
has at least a healthy ratio of negative/edge-case scenarios alongside happy
paths.

## Testing

- **Unit** (`tests/unit/`): pure domain functions, ≥95% coverage on `src/domain/`,
  property-based tests for offset and DST math.
- **Integration** (`tests/integration/`): stores + storage + API clients with
  MSW + `ioredis-mock`. Exercises adversarial inputs — corrupt JSON,
  prototype pollution, quota errors, schema mismatches, retry budgets,
  conflict resolution.
- **E2E** (`tests/e2e/`): Playwright on Chromium and mobile Chromium, plus
  `axe-playwright` for accessibility.

Coverage floors (CI-blocking), measured December 2026. They only go up:

| Layer | Lines | Branches |
|---|---|---|
| `src/domain/` | 95% | 83% |
| `src/infrastructure/` | 68% | 59% |
| `src/application/` | 41% | 34% |
| Overall | 55% | 52% |

The UI and the application hooks are covered mainly by the Playwright suite
(80 tests across desktop and mobile Chromium), which these numbers do not include.

## Privacy and security

- No third-party lookups: place search and zone detection run on the device.
  The only servers involved are this app's own, Kinde (sign-in) and Redis (sync).
- Security headers on every response, including a Content-Security-Policy that
  allows only this origin (scripts need `'unsafe-inline'` for Next's inline page
  data; a nonce would make every page server-rendered).
- The sync API checks the session, refuses cross-site writes, caps bodies at
  1 MB while streaming and validates with Zod against the app's own limits
  (50 workspaces of 50 timezones, bounded strings and dates). Signed-out
  requests never reach Redis.
- Each user is rate-limited per minute with a sliding window (20 loads, 60
  saves, 5 deletes, 30 sync checks), counted and expired in one Redis
  transaction. Saves are compare-and-set, so two at once cannot overwrite each
  other. Redis calls time out after 3 s and each sync request after 10 s, so a
  slow Redis or a flood cannot hold functions open.
- What the code cannot do: limit how many accounts sign up (Kinde's settings),
  stop Redis evicting data when full (use `noeviction`) or rate-limit
  signed-out traffic by IP (the host's firewall).
- Text from links, files and the server is refused if it holds control or
  bidirectional-override characters.

## Sync model

Sync is debounced (2s after the last edit). Each save sends an
`expectedRevision`; the server returns `409` if the local revision is stale,
and the client surfaces a typed conflict event the UI can resolve as
"use server" or "keep local". Network errors retry with exponential backoff
(1s, 2s, 4s, 8s, 16s, then give up). Offline, a save waits and runs when the
connection returns.

## Tech stack

Next.js 16 (Turbopack) · React 19 · TypeScript 6.0 (strict + `noUncheckedIndexedAccess`) ·
Tailwind CSS 4 · TimeGrid design system on Radix primitives · Zustand · Zod 4 · Intl ·
dnd-kit · Kinde · ioredis · Vitest · React Testing Library · MSW · Playwright ·
axe-playwright · fast-check · Lucide icons.

TypeScript stays on 6.0 although 7.0 is out: typescript-eslint and
eslint-config-next support TypeScript below 6.1 only.
