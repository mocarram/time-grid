# TimeGrid design system: Midnight Glass

TimeGrid's look, written down so every screen and every new feature comes out the same: a deep navy ground, frosted-glass cards, ultra-thin clock faces, one aqua action.

Everything here is drawn from the app as it is on `main` (commit `9e2e688`). Where this system changes something, the change is called out and the reason given. Nothing was redesigned for its own sake.

## What is in this folder

| Path | What it is |
| --- | --- |
| `tokens.json` | The single source of colours, type, spacing, radii, shadows, blur, sizes and layers, with a value for each theme. |
| `components/bundle.css` | Component styles. Uses only token variables plus the type and motion variables it declares at the top. |
| `components/<Name>/preview.html` | A static example of each component, in the scenario below. |
| `components/<Name>/README.md` | When to use it, its parts, what it needs, accessibility, do and don't, and where it lives in the code. |
| `tailwind-preset.ts` | Turns every token into a Tailwind theme key under a `tg` prefix (`bg-tg-surface-card`, `rounded-tg-control`, `text-tg-label`). Loaded by the app's `tailwind.config.ts`. |
| `index.ts` | The TypeScript handle: `Tone`, `WorkspaceHue` and `Theme` types for components to use (`import type { Tone } from "@/design-system"`). |
| `tokens.css` | Generated from `tokens.json` before every `dev` and `build`. Not committed. |
| `scripts/build-tokens-css.mjs` | Compiles `tokens.json` into `tokens.css`. |
| `scripts/check-contrast.mjs` | Checks the text and surface pairs the system depends on, in both themes. Exits 1 on a failure, so CI can run it. |
| `scripts/lint-css.mjs` | Fails on raw colours, font sizes, radii, durations or spacing in `bundle.css`, on `--type-*` values that drift from `tokens.json`, on undefined variables, and on preview classes or tones that do not exist. |
| `scripts/gen-previews.mjs` | Rebuilds every `preview.html`. Needs `npm ci` first (it reads Lucide icon shapes from `node_modules`). |

```bash
node design-system/scripts/check-contrast.mjs
```

```bash
node design-system/scripts/lint-css.mjs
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
| Card | Timezone cards | `surface-card`, `border-card`, `blur-card`, `shadow-card` |
| Raised | Rows and tiles inside a card or menu | `surface-raised`, `border-raised`, `blur-raised` |
| Control | Buttons, inputs, triggers | `surface-control`, `border-control`, `blur-control` |
| Overlay | Menus, dialogs, toasts | `surface-overlay`, `blur-raised` (more opaque so text reads over anything) |
| Panel | A column set into a dialog: the meeting planner's names | `surface-panel` (raised is too faint on a dialog) |
| Chip | Meta pills | `surface-chip`, `border-chip`, `blur-chip` |

Do not stack more than two levels.

On daylight, white cannot get whiter, so the levels separate the other way: cards are slightly translucent, raised surfaces are a faint navy well (search field, result rows, tab tracks), and controls are crisp white.

### Tones and workspace hues

Colour that **means something** is a tone. Every tone family has the same four parts:

| Part | Token | Used for |
| --- | --- | --- |
| Solid | `<tone>` | Dots, icons, fills such as the slider range |
| Text | `<tone>-text` | Readable text and icons on the page or a card |
| Tint | `<tone>-tint` | The fill of a tinted control or pill |
| Tint border | `<tone>-tint-border` | Its edge |

The tones are `accent`, `success`, `warning`, `danger` and `abbr`. Accent also has `accent-text-strong`, the text colour on its tint.

In markup a tone is always the same attribute, on any component: `data-tone="success"`. It sets private `--tone-*` variables that the button, icon button, pill, tab, icon tile, menu item, dialog and toast all read. There is no per-component colour API.

Colour that a **person chose** is a workspace hue: `data-accent="blue"` through `"red"`, used only by the icon tile that marks a workspace. It follows the tint formula (the hue at 20% fill and 30% edge) through `color-mix()`. Never use a workspace hue to mean success or warning, and never use a tone as a workspace's identity.

### Colour roles

| Role | Tokens | Means |
| --- | --- | --- |
| CTA | `cta`, `cta-hover`, `cta-border`, `on-cta` | The one primary action (Add Timezone). Aqua; text stays near-black in every state. |
| Accent | `accent`, `accent-text`, `accent-text-strong`, `accent-tint` | The reference timezone, selection, the scrubber, links. |
| Abbreviation | `abbr`, `abbr-text`, `abbr-tint` | A zone added by abbreviation (JST, PST). |
| Success | `success`, `success-text`, `success-tint` | Share, synced, added. |
| Warning | `warning`, `warning-text`, `warning-tint` | Clocks changing soon, offline, changes waiting to sync. |
| Danger | `danger`, `danger-text`, `danger-tint` | Remove, delete, sync failed. |
| Hours | `hours-work`, `hours-shoulder`, `hours-night`, `overlap` | The meeting planner's hours: working, awake, night, shared. Lime lives here only. |
| Selection | `selection`, `selection-edge` | The time chosen in the meeting planner: a clear aqua band with a solid edge. |

### Interaction states

Every control (button, icon button, FAB, tab, result row, menu item, trigger) behaves the same way:

| State | How it looks |
| --- | --- |
| Hover | `state-hover` painted over the control's own fill: white at 6% on midnight, navy at 5% on daylight. Works the same on glass, tinted and transparent controls. The CTA is the one exception: its hover is the explicit `cta-hover` colour. |
| Pressed | `state-press`, which darkens on both themes. A light layer on midnight would lower the contrast of light text on tints. |
| Focus | 2px `focus-ring` outline, 2px offset, on keyboard focus only (`:focus-visible`). |
| Disabled | `opacity-disabled` (0.5) and a not-allowed cursor. Nothing a person must read is ever disabled: an "already added" search result stays readable and only goes quiet. |
| Touch | On coarse pointers, small buttons, small icon buttons and tabs grow to `size-control-md` (40px). |

Things that are not clickable, such as timezone cards, have no hover state. A tone on an icon button shows on hover and keyboard focus, and at rest on devices without hover; the icon and its label always carry the meaning.

### Typography

Inter, with `font-variant-numeric: tabular-nums` on every time so digits do not jump as the scrubber moves.

| Style | Size / line / weight | Use |
| --- | --- | --- |
| `display-brand` | 48 / 48 / 100 | The wordmark |
| `time-xl` | 36 / 40 / 100 | Card times |
| `title` | 20 / 28 / 300 | Dialog titles |
| `body-strong` | 16 / 24 / 500 | City names, result titles |
| `body` | 16 / 24 / 400 | Text people type, longer copy |
| `lead` | 16 / 24 / 300 | Tagline, empty-state copy |
| `label`, `body-sm` | 14 / 20 / 500 and 400 | Buttons, secondary text |
| `caption` | 12 / 16 / 500 | Pills, hints, legends, small buttons |
| `micro` | 10 / 14 / 500 | Version tag, hour numbers in the timeline |
| `code-sm`, `code-lg` | 12 / 16 / 500 and 18 / 28 / 700 mono | Offsets, abbreviation codes |

Weight 100 is only for 36px and larger. Below that it is too thin to read.

The design-system page turns each style into a class (`.label`); components use the matching shorthand variable instead, `font: var(--type-label)`, declared at the top of `bundle.css`. `lint-css.mjs` fails if the two ever disagree, and no component sets `font-size` or `line-height` on its own.

### Spacing, radius, elevation, blur

- Spacing steps: 4, 6, 8, 12, 16, 24, 32, 48 (`space-1` to `space-12`). Cards pad 24; controls gap 8.
- Radius: 4 (`radius-xs`: hours cells, swatches), 6 (`radius-sm`: skeletons, tiles), 8 (`radius-inner`), 12 (`radius-control`), 16 (`radius-card`), pill. `radius-inner` is for controls nested in a 12px container with 4px padding (tabs, menu items), so the corners stay concentric: 12 minus 4.
- Icon sizes: 12, 16, 20, 24, 48 (`size-icon-sm` to `size-icon-xl`). Control heights: 32, 40, 48 (`size-control-sm` to `-lg`); FABs 56.
- Elevation is mostly blur. Shadows: `shadow-card` for cards, `shadow-glow` for the reference card and hovered FABs, `shadow-drag` while dragging.
- Blur steps: 4 (chip, light scrim), 12 (control), 24 (raised, overlay), 40 (card), 64 (drag).

### Motion

`tokens.json` has no motion family, so motion is declared as variables at the top of `bundle.css` and used everywhere through them. The easing for all of it is `--ease-out`, `cubic-bezier(0, 0, 0.2, 1)`.

| Variable | Duration | Used for |
| --- | --- | --- |
| `--duration-quick` | 200ms | Colour, border and background changes on hover and press |
| `--duration-base` | 300ms | Movement: FAB hover scale (1.1), icon rotation (plus 90°, close 90°, share 12°), card drag |
| `--duration-slow` | 500ms | Entrances and settling |
| `--duration-pulse` | 2s | Skeleton loop |
| (in code) | 50ms per item opening, 30ms closing | Speed-dial stagger, from `feat-theme` |

Under `prefers-reduced-motion: reduce`, the base and slow durations become 0, scale and rotation are off, and the skeleton stops pulsing. Colour fades stay, because they do not move anything. Today the app has no reduced-motion handling.

### Layout

- Content is centred, at most 1024px wide (`size-container`, Tailwind `max-w-5xl` today) with 24px side padding.
- The reference card sits above the grid at full width. Other cards: one column below 1024px, two from 1024px (`lg`), three from 1280px (`xl`), with a 24px gap. This matches `app/page.tsx:655`.
- The FAB cluster sits bottom-right, inset by `env(safe-area-inset-*)`, and the page has bottom padding equal to the cluster so it never covers the footer or the last card. Today it does on small screens.
- Layers: content 10, light scrim 40, FABs 50, overlays 60, toasts 70 (above dialogs, so a message about what a dialog did is seen).

### Iconography

[Lucide](https://lucide.dev) at 2px stroke, 16px by default (`size-icon-sm` 12 in pills, `size-icon-md` 20 in dialog titles and mini FABs, `size-icon-lg` 24 in FABs, `size-icon-xl` 48 in empty states). Icons are decorative (`aria-hidden`) unless they are the only content of a button, in which case the button has an `aria-label`.

## Accessibility

- **Contrast.** `scripts/check-contrast.mjs` composites each glass stack and checks it. It covers rest, hover and pressed states, and the solid status dots (non-text, 3:1). Current results (midnight / daylight): `text-muted` on card 6.65 / 7.31, on controls 5.27 / 7.52; CTA text 12.32 / 9.88; danger text on a hovered danger button 4.94 / 5.14, pressed 7.04 / 4.84; focus ring against the page 7.02 / 4.72; scrubber fill against its track 3.98 / 3.48 (non-text, needs 3). Ratios assume a flat ground; treat anything within 0.3 of its minimum as needing a look on real glass.
- **What this fixes.** Placeholder and hint text uses `text-slate-500` today, which measures about 2.84:1 on the input glass and 3.58:1 on a card (minimum 4.5). The Add button's hover turns its icon white on lime, about 1.31:1.
- **Never colour alone.** Warnings carry an icon and words; the hours grid shows numbers and has a legend.
- **Touch.** Small buttons, small icon buttons and tabs grow to 40px on coarse pointers. Nothing that carries meaning is hover-only: speed-dial labels are always visible, and on devices without hover, icon-button tones show at rest.
- **Keyboard.** Every control is reachable and shows a 2px focus ring with a 2px offset. Dragging cards has a keyboard path (dnd-kit's keyboard sensor).
- **Screen readers.** Relative offsets and the scrubber value are read in words; the hours grid has a text summary.

## Themes

`midnight` is the default. `daylight` is the light theme: it keeps the same roles, passes the same contrast checks, and separates its glass levels with navy wells rather than whiter whites; the wordmark has no glow on it. Users choose Dark, Light or System in Settings (`src/ui/theme/theme.ts`); an inline script in `app/layout.tsx` sets `data-theme` on `<html>` before the first paint. Each theme also sets `color-scheme`, so native controls and scrollbars match. It has been checked in a desktop browser at phone and laptop sizes, not yet on physical devices outdoors.

## Using it in the app

This folder lives at the root of the app's repository and **is** the app's design system: the app reads it directly, so a change here is a change in the product. It also mirrors the published design-system page file for file (`tokens.json`, `README.md`, `components/…`, `assets/…`), so republishing the page is a copy, not a translation. The repository is the source; the page is the mirror.

### How the app consumes it

| Layer | Where | How |
| --- | --- | --- |
| Tokens | `design-system/tokens.json` → `design-system/tokens.css` | `npm run ds:tokens`, run automatically by `predev` and `prebuild`. |
| Component styles | `design-system/components/bundle.css` | Imported by `app/globals.css` into the `components` cascade layer: above Tailwind's reset (`base`), below its utilities, so a utility can still adjust a component. Tokens go into the `theme` layer. |
| Tailwind (v4) | `design-system/tailwind-preset.ts` | `presets: [designSystem]` in `tailwind.config.ts`, loaded by `@config` in `globals.css`. Utilities use the `tg` prefix; spacing stays Tailwind's own numbers, which equal the space tokens (1, 1.5, 2, 3, 4, 6, 8, 12). |
| Types | `design-system/index.ts` | `import type { Tone } from "@/design-system"` in components. |
| Font | `app/layout.tsx`, `app/globals.css` | `next/font` self-hosts Inter and exposes it as `--font-inter`; `globals.css` points `--font-sans` at it. |
| Theme | `<html data-theme="midnight">` | Switching themes is changing that attribute. |

### Commands

```bash
npm run ds:check
```

```bash
npm run ds:previews
```

`ds:check` runs the lint and the contrast check. `ds:previews` rebuilds the preview pages after a component change.

### Scrollbars

Every scroll area gets a thin thumb in `scrollbar-thumb` on a clear track, set once on the root in `bundle.css` (Scrollbars): `scrollbar-color` is inherited and only the root's value styles the page's own scrollbar, while `scrollbar-width` is set on each element because it is not inherited. Mark a scroll area `tg-scroll` and its thumb brightens to `scrollbar-thumb-hover` while it is hovered or focused within. Per MDN's compatibility data, Chrome and Edge support the standard properties from 121, Firefox from 64, and Safari from 26.2 (`scrollbar-width` from 18.2); older Safari gets the `::-webkit-scrollbar` fallback. Chrome may still draw its own arrow buttons, which the standard properties cannot remove.

### Rules for code in the app

1. **Change a value in `tokens.json`, never in CSS or a component.** The lint fails on raw colours, font sizes, radii, durations or spacing in `bundle.css`.
2. **No app stylesheet may redefine a token's custom property.** The lint fails on any such clash (shadcn's `--accent` once collided with the token `--accent`).
3. **Components render the `tg-*` classes and take a `tone` prop** rendered as `data-tone`. The lint checks every `tg-*` class used under `app/`, `hooks/`, `lib/` and `src/` exists, and that tones are known.
4. **React components live in `src/ui/ds/`**: Button, IconButton, Fab, Pill, IconTile, Dialog, ConfirmDialog, Menu, Popover, Tabs, Field, ChoiceGroup and Calendar. They map props to classes and wrap Radix for behaviour; features in `src/ui/features/` compose them.
5. **Utilities for layout and one-offs use the `tg` keys** (`gap-6`, `text-tg-text-muted`, `rounded-tg-card`). The lint fails on Tailwind palette classes (`bg-slate-800`, `hover:text-blue-300`) and literal colours (`bg-[#fff]`) anywhere in app code.
6. **CI runs `npm run ds:check`**, the unit tests and Playwright tests that check computed styles, so a broken stylesheet cannot pass on green unit tests.

## Changes from the current app

- The Add button moves from lime to aqua, so the action no longer shares a hue with working hours (lime) or share and success (green). Its hover keeps dark text and icon (was white on lime).
- Abbreviation tab and entries use the abbreviation orange everywhere (tab was lime).
- Abbreviation cards and rows use an orange TZ pill instead of a thick left border.
- City names use CSS ellipsis (were cut at 10 characters in JavaScript).
- Card action icons keep their tone on hover, gain it on keyboard focus, and show it at rest on touch screens (it was hover-only everywhere).
- Timezone cards lose their hover effect: they are not clickable, only their actions are.
- One hover and press treatment for every control, replacing white/20 fills, a brightness filter and per-component hovers.
- Semantic colour moves to one `data-tone` attribute; toasts and account tiles stop borrowing workspace hues to mean success or warning.
- `slate-500` hint text replaced by `text-muted`; `gray-*` and `slate-*` no longer mixed.
- FAB cluster respects safe areas and no longer covers the footer.
- Reduced-motion support added.
- New: DST warning pill, meeting-planner time range picker, empty state, speed dial (from `feat-theme`), 12h/24h control.
- App icons should be redrawn in the navy and blue palette; the current ones are black and grey (`public/icon.svg`).

## Not synced from the code

- Inter comes from Google Fonts in the previews; the app should self-host it with `next/font`.
- There is no React bundle here. Previews are static HTML built from the same class names the components will use.
- Icons are Lucide (`lucide-react` 0.446 in `package.json`). Their shapes are copied into previews at build time.
