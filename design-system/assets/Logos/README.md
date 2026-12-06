# Logos

The TimeGrid mark: a clock face with hour and minute hands and four hour dots, in a rounded square.

`timegrid-mark.svg` is `public/icon.svg` from the repository, unchanged. In the repository no second copy is kept: use `public/icon.svg`. The same drawing is in `public/icon-192.svg`, `icon-512.svg` and `apple-touch-icon.svg` at other sizes.

## Known mismatch

The mark is drawn in black (`#000000`), dark grey (`#1a1a1a`, `#333333`) and white, while the app is navy and blue. In the header the app does not use these files; it draws a Lucide `Clock` icon in an accent tile instead (see the BrandHeader component). On a phone home screen, the black square will look unrelated to the app it opens.

## For the PWA (planned)

Redraw the mark in the system's colours before shipping install support:

- Background `bg` (#0f172a), clock ring and hands in `accent-text` or `text`, optionally one lime (`cta`) hour dot.
- Export PNGs at 192 and 512 px, a 512 px maskable version with the clock inside the central 80% safe zone, and a 180 px `apple-touch-icon.png`. iOS does not use SVG for home-screen icons.
- Keep the SVG for the favicon.

Until then, use the current file as is. Do not recolour it ad hoc in a component.
