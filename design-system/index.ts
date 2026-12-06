// The design system's handle for TypeScript code.
//
// Styles come from CSS (tokens.css and components/bundle.css, imported once in
// app/layout.tsx). This file only names the values components may pass, so a
// typo is a type error instead of an unstyled element. scripts/lint-css.mjs
// checks these lists against the [data-tone] and [data-accent] rules in
// components/bundle.css.

/** Semantic colour: set as data-tone on any component. */
export const TONES = ["accent", "success", "warning", "danger", "abbr"] as const;
export type Tone = (typeof TONES)[number];

/** A workspace's own hue: set as data-accent on its icon tile only. */
export const WORKSPACE_HUES = ["blue", "green", "purple", "orange", "pink", "cyan", "yellow", "red"] as const;
export type WorkspaceHue = (typeof WORKSPACE_HUES)[number];

/** Themes in tokens.json; set as data-theme on <html>. midnight is the default. */
export const THEMES = ["midnight", "daylight"] as const;
export type Theme = (typeof THEMES)[number];
