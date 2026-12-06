# TimeGrid design system: Midnight Glass

TimeGrid's look, written down so every screen and every new feature comes out the same: a deep navy ground, frosted-glass cards, ultra-thin clock faces, one aqua action.

Everything here is drawn from the app as it is on `main` (commit `9e2e688`). Where this system changes something, the change is called out and the reason given. Nothing was redesigned for its own sake.

## What is in this folder

| Path | What it is |
| --- | --- |
| `tokens.json` | The single source of colours, type, spacing, radii, shadows, blur, sizes and layers, with a value for each theme. |
| `components/bundle.css` | Component styles. Uses only token variables, never raw colours. |
| `components/<Name>/preview.html` | A static example of each component, in the scenario below. |
| `components/<Name>/README.md` | When to use it, its parts, what it needs, accessibility, do and don't, and where it lives in the code. |
| `scripts/build-tokens-css.mjs` | Compiles `tokens.json` into CSS variables (`tokens.css`, generated, not committed). |
| `scripts/check-contrast.mjs` | Checks the text and surface pairs the system depends on, in both themes. Exits 1 on a failure, so CI can run it. |
| `scripts/gen-previews.mjs` | Rebuilds every `preview.html`. Needs `npm ci` first (it reads Lucide icon shapes from `node_modules`). |

```bash
node design-system/scripts/check-contrast.mjs
```

```bash
node design-system/scripts/build-tokens-css.mjs app/tokens.css
```

### The preview scenario

Every preview shows the same moment so the components agree with each other: **Friday 23 October 2026, 2:00 PM in Dhaka** (08:00 UTC). London is on BST and its clocks go back on Sunday 25 October; New York changes on 1 November. All times are computed with `Intl`, not typed in, so the DST warning and the shared hours (2 to 5 PM in Dhaka) are real results.

## Principles

1. **The time is the hero.** The biggest, thinnest type on any screen is a clock time. Everything else is quieter.
2. **Glass on a calm ground.** Surfaces are translucent layers over a dark navy gradient, never flat boxes. Depth comes from blur and a hairline border, not heavy shadows.
3. **Colour means something.** Aqua is the one primary action. Blue is the reference and selection. Lime is time people can meet: working hours and shared hours. Orange is a timezone abbreviation. Green is share and success. Amber is a warning. If a colour does not carry one of these meanings, it should be neutral.
4. **Right across DST, or not at all.** A wrong time is worse than no time. Offsets are always computed from the IANA zone at the moment being shown; the UI says when clocks are about to change.
5. **Works for everyone.** Readable contrast, usable by touch and keyboard, calm under reduced motion, and installable on a phone.

## Voice and content

- **Spelling:** "timezone" as one word, as the app already does. "Reference" for the zone everything is compared against (see the open decision in `docs/REVAMP_PLAN.md`).
- **Title Case** for buttons, menu items, tabs, dialog titles and section headings: Add Timezone, Create Workspace, Set Time, Sign In. Short words (to, of, in, and) stay lowercase: Save to Cloud.
- **Sentence case** for everything that reads as a sentence: descriptions, tooltips, toasts, placeholders, empty states, `aria-label`s. "Share link copied", "Remove New York".
- Times as people say them: 9:00 AM, not 09:00:00. Dates as "23rd October". Relative offsets as "-5h" in pills and "5 hours behind Dhaka" for screen readers.
- Name the thing in destructive actions and say what goes with it: "Delete Product team and its 4 timezones?". Prefer Undo in a toast over a confirm dialog for anything that can be undone, such as removing one timezone.
- Never blame the user. "You're offline. Changes are saved on this device and sync when you reconnect."

## Visual foundations

### Ground

The page background is `bg` with a soft centre glow (`bg-glow`) and a diagonal gradient through `bg-mid`, on `bg-deep`. All glass assumes it sits on this ground.

### Glass levels

| Level | Use | Tokens |
| --- | --- | --- |
| Card | Timezone cards, the hours timeline | `surface-card`, `border-card`, `blur-card`, `shadow-card` |
| Raised | Rows and tiles inside a card or menu | `surface-raised`, `border-raised`, `blur-raised` |
| Control | Buttons, inputs, triggers | `surface-control`, `border-control`, `blur-control` |
| Overlay | Menus, dialogs, toasts | `surface-overlay`, `blur-raised` (more opaque so text reads over anything) |
| Chip | Meta pills | `surface-chip`, `border-chip`, `blur-chip` |

Do not stack more than two levels.

### Tints

Coloured fills follow one formula: the hue's 500 shade at **20%** for the fill, at **30%** for the border, and a light shade for the text or icon. The eight workspace hues (`ws-blue` to `ws-red`) use it through `color-mix()`; intent tints (`accent-tint`, `success-tint`, `warning-tint`, `danger-tint`, `abbr-tint`) are stored as tokens.

### Colour roles

| Role | Tokens | Means |
| --- | --- | --- |
| CTA | `cta`, `cta-hover`, `cta-border`, `on-cta` | The one primary action (Add Timezone). Aqua; text stays near-black in every state. |
| Accent | `accent`, `accent-text`, `accent-text-strong`, `accent-tint` | The reference timezone, selection, the scrubber, links. |
| Abbreviation | `abbr`, `abbr-strong`, `abbr-tint` | A zone added by abbreviation (JST, PST). |
| Success | `success`, `success-text`, `success-tint` | Share, synced, added. |
| Warning | `warning`, `warning-text`, `warning-tint` | Clocks changing soon, offline. |
| Danger | `danger-text`, `danger-tint` | Remove and delete. |
| Hours | `hours-work`, `hours-shoulder`, `hours-night`, `overlap` | The hours timeline: working, awake, night, shared. Lime lives here only. |

### Typography

Inter, with `font-variant-numeric: tabular-nums` on every time so digits do not jump as the scrubber moves.

| Style | Size / line / weight | Use |
| --- | --- | --- |
| `display-brand` | 48 / 48 / 100 | The wordmark |
| `time-xl` | 36 / 40 / 100 | Card times |
| `title` | 20 / 28 / 300 | Dialog titles |
| `body-strong`, `body` | 16 / 24 / 500 and 300 | City names, body copy |
| `label`, `body-sm` | 14 / 20 / 500 and 400 | Buttons, secondary text |
| `caption` | 12 / 16 / 500 | Pills, hints |
| `micro` | 10 / 14 / 500 | Version tags |
| `code-sm`, `code-lg` | 12 / 16 / 500 and 18 / 28 / 700 mono | Offsets, abbreviation codes |

Weight 100 is only for 36px and larger. Below that it is too thin to read.

### Spacing, radius, elevation, blur

- Spacing steps: 4, 6, 8, 12, 16, 24, 32, 48 (`space-1` to `space-12`). Cards pad 24; controls gap 8.
- Radius: 6 (`radius-sm`), 12 (controls), 16 (cards), pill.
- Elevation is mostly blur. Shadows: `shadow-card` for cards, `shadow-glow` for the reference card and hovered FABs, `shadow-drag` while dragging.
- Blur steps: 4 (chip), 12 (control), 24 (raised, overlay), 40 (card), 64 (drag).

### Motion

| What | Duration | Notes |
| --- | --- | --- |
| Colour and border on hover | 200ms | |
| Most transitions (cards, buttons) | 300ms | ease-out |
| FAB entrance and settling | 500ms | |
| Hover scale on FABs | 300ms | scale 1.1 |
| Icon rotation (plus 90°, close 90°, share 12°) | 200 to 300ms | |
| Speed-dial stagger | 50ms per item opening, 30ms closing | from `feat-theme` |

Under `prefers-reduced-motion: reduce`, scale, rotation, stagger and skeleton pulse are off and transitions become instant. Today the app has no reduced-motion handling.

### Layout

- Content is centred, at most 1024px wide (`size-container`, Tailwind `max-w-5xl` today) with 24px side padding.
- The reference card sits above the grid at full width. Other cards: one column below 1024px, two from 1024px (`lg`), three from 1280px (`xl`), with a 24px gap. This matches `app/page.tsx:655`.
- The FAB cluster sits bottom-right, inset by `env(safe-area-inset-*)`, and the page has bottom padding equal to the cluster so it never covers the footer or the last card. Today it does on small screens.
- Layers: content 10, light scrim 40, FABs 50, overlays 60.

### Iconography

[Lucide](https://lucide.dev) at 2px stroke, 16px by default (12 in pills, 20 in dialog titles, 24 in FABs). Icons are decorative (`aria-hidden`) unless they are the only content of a button, in which case the button has an `aria-label`.

## Accessibility

- **Contrast.** `scripts/check-contrast.mjs` composites each glass stack and checks it. Current results (midnight / daylight): `text-muted` on card 6.65 / 7.38, on controls 5.27 / 7.51; CTA text 12.32 / 9.88; focus ring against the page 7.02 / 4.72; scrubber fill against its track 3.98 / 3.48 (non-text, needs 3). Ratios assume a flat ground; treat anything within 0.3 of its minimum as needing a look on real glass.
- **What this fixes.** Placeholder and hint text uses `text-slate-500` today, which measures about 2.84:1 on the input glass and 3.58:1 on a card (minimum 4.5). The Add button's hover turns its icon white on lime, about 1.31:1.
- **Never colour alone.** Warnings carry an icon and words; the hours grid shows numbers and has a legend.
- **Touch.** Small icon buttons grow to 40px on coarse pointers. Nothing is hover-only: card actions show their intent colour at rest, and speed-dial labels are always visible.
- **Keyboard.** Every control is reachable and shows a 2px focus ring with a 2px offset. Dragging cards has a keyboard path (dnd-kit's keyboard sensor).
- **Screen readers.** Relative offsets and the scrubber value are read in words; the hours grid has a text summary.

## Themes

`midnight` is the default and the app as it is today. `daylight` is a **draft** light theme that keeps the same roles and passes the same contrast checks, but its glass levels are close in value and have not been tested on real devices. Switch with `data-theme` on `<html>`. Do not ship daylight until it has had a design pass.

## Using it in the app

1. `tokens.json` stays the source. `build-tokens-css.mjs` writes the variables into a CSS file imported by `app/layout.tsx`.
2. `tailwind.config.ts` maps theme keys to the variables (`colors.surface.card: 'var(--surface-card)'`, `colors.accent.text`, `spacing`, `borderRadius`, `blur`), and the shadcn variables (`--background`, `--primary`, `--ring` and so on) are set from the same tokens, so shadcn components inherit them.
3. Component variants are written once with `cva` (Button, IconButton, Pill, Tabs) and reused, instead of long class strings per call site.
4. A lint rule bans raw palette classes (`bg-slate-*`, `text-lime-*`, `border-white/20` and friends) outside `components/ui`. The Tailwind safelist for workspace colours goes away.
5. CI runs `check-contrast.mjs`, the unit tests, and a Playwright screenshot of the home page so a broken stylesheet cannot pass on green unit tests (this happened on the refactor branch).

## Changes from the current app

- The Add button moves from lime to aqua, so the action no longer shares a hue with working hours (lime) or share and success (green). Its hover keeps dark text and icon (was white on lime).
- Abbreviation tab and entries use the abbreviation orange everywhere (tab was lime).
- Abbreviation cards and rows use an orange TZ pill instead of a thick left border.
- City names use CSS ellipsis (were cut at 10 characters in JavaScript).
- Card action icons show their colour at rest (were hover-only).
- `slate-500` hint text replaced by `text-muted`; `gray-*` and `slate-*` no longer mixed.
- FAB cluster respects safe areas and no longer covers the footer.
- Reduced-motion support added.
- New: DST warning pill, hours timeline, empty state, speed dial (from `feat-theme`), 12h/24h control.
- App icons should be redrawn in the navy and blue palette; the current ones are black and grey (`public/icon.svg`).

## Not synced from the code

- Inter comes from Google Fonts in the previews; the app should self-host it with `next/font`.
- There is no React bundle here. Previews are static HTML built from the same class names the components will use.
- Icons are Lucide (`lucide-react` 0.446 in `package.json`). Their shapes are copied into previews at build time.
