# Brand header

The TimeGrid lockup at the top of the page: clock mark, wordmark, version tag and tagline.

**Status:** Existing, restyled to tokens.

## Anatomy
`tg-brand__lockup`: `__mark` (clock icon in an accent tile), `__word` ("TimeGrid", `display-brand`: 48px, weight 100, soft text glow), `__version` (micro pill, placed just past the last letter whatever its length), `__tagline` ("Synchronize time across the globe", light).

## Rules
- Weight 100 is only for type 36px and larger (the wordmark and card times). Below that it is too thin to read.
- The wordmark glow (`shadow-text-glow`) is the only text glow in the app, and only on midnight. On daylight it is `none`.

## Accessibility
- The wordmark is the page `<h1>`.
- The version pill is decorative to most users; keep it short.

## Source
- Current: `components/header/Header.tsx`
- Target: same, plus the header's workspace switcher and account button
- Preview: static, hand-written from the current markup and styled by `bundle.css` (there is no React bundle yet)
