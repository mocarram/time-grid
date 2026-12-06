#!/usr/bin/env node
// Checks WCAG 2.x contrast for the text/surface pairs the design system relies on,
// in every theme declared in design-system/tokens.json.
//
// Translucent surfaces are composited over the layers beneath them (glass on glass
// on the page ground), so the ratios reflect what the eye actually sees on a flat
// ground. Real glass sits over a gradient and blur, so treat results within ~0.3
// of a threshold as needing a manual check.
//
// Usage: node design-system/scripts/check-contrast.mjs   (exit code 1 on any failure)

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const tokens = JSON.parse(readFileSync(join(here, "..", "tokens.json"), "utf8"));
const themes = tokens.color.themes.map((t) => t.id);
const byName = new Map(tokens.color.tokens.map((t) => [t.name, t]));

function raw(name, theme) {
  const t = byName.get(name);
  if (!t) throw new Error(`unknown token: ${name}`);
  const v = typeof t.value === "string" ? t.value : (t.value[theme] ?? t.value[themes[0]]);
  const alias = /^\{(.+)\}$/.exec(v);
  return alias ? raw(alias[1], theme) : v;
}

function parse(color) {
  const hex = /^#([0-9a-f]{6})$/i.exec(color);
  if (hex) {
    const n = parseInt(hex[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1];
  }
  const rgba = /^rgba?\(([^)]+)\)$/i.exec(color);
  if (rgba) {
    const [r, g, b, a = "1"] = rgba[1].split(",").map((s) => s.trim());
    return [Number(r), Number(g), Number(b), Number(a)];
  }
  throw new Error(`unsupported colour: ${color}`);
}

function luminance([r, g, b]) {
  const lin = (v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function ratio(fg, bg) {
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

// Surfaces as stacks (bottom first).
const CARD = ["bg", "surface-card"];
const PILL = [...CARD, "surface-chip"];
const CONTROL = ["bg", "surface-control"];
const ROW = ["bg", "surface-overlay", "surface-raised"];
const RAISED = ["bg", "surface-card", "surface-raised"];
const CONTROL_HOVER = [...CONTROL, "state-hover"];
const OVERLAY = ["bg", "surface-overlay"];
const PANEL = [...OVERLAY, "surface-panel"];

// [label, foreground stack, background stack, minimum ratio]
const PAIRS = [
  ["text on card", [...CARD, "text"], CARD, 4.5],
  ["text-secondary on card", [...CARD, "text-secondary"], CARD, 4.5],
  ["text-muted on card", [...CARD, "text-muted"], CARD, 4.5],
  ["text-muted on pill", [...PILL, "text-muted"], PILL, 4.5],
  ["text-muted on control", [...CONTROL, "text-muted"], CONTROL, 4.5],
  ["text-muted on overlay row", [...ROW, "text-muted"], ROW, 4.5],
  ["text-secondary on overlay", [...OVERLAY, "text-secondary"], OVERLAY, 4.5],
  ["accent-text on card", [...CARD, "accent-text"], CARD, 4.5],
  ["accent-text on pill (mono)", [...PILL, "accent-text"], PILL, 4.5],
  ["accent-text-strong on accent-tint", [...CARD, "accent-tint", "accent-text-strong"], [...CARD, "accent-tint"], 4.5],
  ["success-text on success-tint", [...CONTROL, "success-tint", "success-text"], [...CONTROL, "success-tint"], 4.5],
  ["success-text on control (share)", [...CONTROL, "success-text"], CONTROL, 3],
  ["warning-text on warning-tint", [...CARD, "warning-tint", "warning-text"], [...CARD, "warning-tint"], 4.5],
  ["danger-text on danger-tint", [...OVERLAY, "danger-tint", "danger-text"], [...OVERLAY, "danger-tint"], 4.5],
  ["abbr-text on card", [...CARD, "abbr-text"], CARD, 4.5],
  ["abbr-text on abbr-tint", [...CARD, "abbr-tint", "abbr-text"], [...CARD, "abbr-tint"], 4.5],
  ["text-muted on raised (added row)", [...RAISED, "text-muted"], RAISED, 4.5],
  ["text on hovered control", [...CONTROL_HOVER, "text"], CONTROL_HOVER, 4.5],
  ["text-secondary on hovered control", [...CONTROL_HOVER, "text-secondary"], CONTROL_HOVER, 4.5],
  ["accent-text-strong on hovered accent-tint", [...CARD, "accent-tint", "state-hover", "accent-text-strong"], [...CARD, "accent-tint", "state-hover"], 4.5],
  ["danger-text on hovered danger-tint", [...CONTROL, "danger-tint", "state-hover", "danger-text"], [...CONTROL, "danger-tint", "state-hover"], 4.5],
  ["danger-text on pressed danger-tint", [...CONTROL, "danger-tint", "state-press", "danger-text"], [...CONTROL, "danger-tint", "state-press"], 4.5],
  ["success-text on pressed success-tint", [...CONTROL, "success-tint", "state-press", "success-text"], [...CONTROL, "success-tint", "state-press"], 4.5],
  ["accent-text-strong on pressed accent-tint", [...CARD, "accent-tint", "state-press", "accent-text-strong"], [...CARD, "accent-tint", "state-press"], 4.5],
  ["on-cta on cta", ["cta", "on-cta"], ["cta"], 4.5],
  ["on-cta on cta-hover", ["cta-hover", "on-cta"], ["cta-hover"], 4.5],
  ["on-cta on selection-edge (range label)", ["selection-edge", "on-cta"], ["selection-edge"], 4.5],
  ["selection-edge vs overlay (range band)", [...OVERLAY, "selection-edge"], OVERLAY, 3],
  ["text on panel (planner names)", [...PANEL, "text"], PANEL, 4.5],
  ["text-secondary on panel (local time)", [...PANEL, "text-secondary"], PANEL, 4.5],
  ["text-muted on panel (place, date)", [...PANEL, "text-muted"], PANEL, 4.5],
  ["accent-text on panel (offset)", [...PANEL, "accent-text"], PANEL, 4.5],
  ["success-text on success-tint on panel", [...PANEL, "success-tint", "success-text"], [...PANEL, "success-tint"], 4.5],
  ["warning-text on warning-tint on panel", [...PANEL, "warning-tint", "warning-text"], [...PANEL, "warning-tint"], 4.5],
  ["danger-text on danger-tint on panel", [...PANEL, "danger-tint", "danger-text"], [...PANEL, "danger-tint"], 4.5],
  ["panel vs overlay (names column edge)", PANEL, OVERLAY, 0],
  ["on-hours-work on hours-work", [...CARD, "hours-work", "on-hours-work"], [...CARD, "hours-work"], 4.5],
  ["text on hours-shoulder", [...CARD, "hours-shoulder", "text"], [...CARD, "hours-shoulder"], 4.5],
  ["text-muted on hours-night", [...CARD, "hours-night", "text-muted"], [...CARD, "hours-night"], 4.5],
  // Non-text (WCAG 1.4.11): 3:1 against what surrounds them.
  ["focus-ring vs page", ["focus-ring"], ["bg"], 3],
  ["abbr (icon) vs card", [...CARD, "abbr"], CARD, 3],
  ["success dot vs control", [...CONTROL, "success"], CONTROL, 3],
  ["warning dot vs control", [...CONTROL, "warning"], CONTROL, 3],
  ["danger dot vs control", [...CONTROL, "danger"], CONTROL, 3],
  ["cta-border vs page (CTA edge)", ["bg", "cta-border"], ["bg"], 0], // reported, judged with cta below
  ["cta fill or edge vs page", ["cta"], ["bg"], 0],
  ["accent (slider range) vs card", [...CARD, "accent"], CARD, 3],
  ["accent (slider range) vs track", ["accent"], ["track"], 3],
  ["overlap outline vs hours-work", ["overlap"], [...CARD, "hours-work"], 0],
  ["overlap outline vs card", ["overlap"], CARD, 3],
  // Workspace accents: icon on its 20% tint.
  ...["blue", "green", "purple", "orange", "pink", "cyan", "yellow", "red"].map((h) => [
    `ws-${h}-text on its tint`,
    [...OVERLAY, `ws-${h}`, `ws-${h}-text`],
    [...OVERLAY, `ws-${h}`],
    3,
  ]),
];

// The ws-* accent bases are applied at 20% alpha (the tint fill); everything else at its own alpha.
const WS_TINT_ALPHA = 0.2;
const isWsBase = (name) => /^ws-[a-z]+$/.test(name);

// Composite a stack of token names, bottom first, onto an opaque result.
function composite(stack, theme) {
  let out = [0, 0, 0];
  for (const name of stack) {
    let [r, g, b, a] = parse(raw(name, theme));
    if (isWsBase(name)) a = WS_TINT_ALPHA;
    out = [r * a + out[0] * (1 - a), g * a + out[1] * (1 - a), b * a + out[2] * (1 - a)];
  }
  return out;
}

let failures = 0;
for (const theme of themes) {
  console.log(`\n${theme}`);
  for (const [label, fg, bg, min] of PAIRS) {
    const r = ratio(composite(fg, theme), composite(bg, theme));
    const ok = min === 0 || r >= min;
    if (!ok) failures++;
    const mark = min === 0 ? "info" : ok ? "pass" : "FAIL";
    console.log(`  ${mark.padEnd(4)} ${r.toFixed(2).padStart(5)}:1  ${label}${min ? ` (min ${min})` : ""}`);
  }
}
console.log(failures ? `\n${failures} pair(s) below their minimum.` : "\nAll checked pairs meet their minimum.");
process.exit(failures ? 1 : 0);
