# Logos

The TimeGrid mark: a clock face (ring, hour and minute hands at 12 and 3, four
hour dots) on a navy tile. One hour dot is aqua, the colour of the app's one
primary action.

| File | Use |
| --- | --- |
| `mark.svg` | The mark on its rounded tile: favicon (`public/icon.svg`), the 192 and 512 px "any" icons |
| `mark-maskable.svg` | Full-bleed ground with the clock inside the central 80% safe zone: the maskable icon and iOS `apple-touch-icon` (iOS applies its own mask) |

Colours are midnight tokens: `bg` #0f172a (ground), `accent-text` #60a5fa
(ring), `accent-text-strong` #93c5fd (minute hand, dots), `text` #ffffff (hour
hand, hub), `cta` #67e8f9 (the 12 o'clock dot).

## Build

```bash
npm run icons
```

`scripts/build-icons.mjs` renders the PNGs in `public/icons/`, `public/favicon.ico`
(16 and 32 px) and copies `mark.svg` to `public/icon.svg`, using Playwright's
Chromium (set `PW_CHROMIUM_PATH` to use an installed one). Edit the SVGs here,
never the generated files.

The header does not use these files: it draws a Lucide `Clock` in an accent
tile (BrandHeader).
