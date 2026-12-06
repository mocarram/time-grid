#!/usr/bin/env node
// Compiles design-system/tokens.json into CSS custom properties.
//
//   node design-system/scripts/build-tokens-css.mjs [out.css]
//
// Output shape (same names the design-system page generates, so the component
// CSS works unchanged in both places):
//   :root, [data-theme="<first>"] { --<color>; --<shadow> }
//   [data-theme="<other>"]        { overrides }
//   :root                         { --<space|radius|blur|size|z…>; --font-<family> }
// Colors that alias another token ("{name}") become var(--name).

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const tokens = JSON.parse(readFileSync(join(here, "..", "tokens.json"), "utf8"));
const out = process.argv[2] ?? join(here, "..", "tokens.css");

const themes = tokens.color.themes.map((t) => t.id);
const [first, ...rest] = themes;
const cssName = (name) => `--${name.replace(/\./g, "\\.")}`;
const resolve = (v) => {
  const alias = /^\{(.+)\}$/.exec(v);
  return alias ? `var(${cssName(alias[1])})` : v;
};
const valueFor = (token, theme) =>
  typeof token.value === "string" ? (theme === first ? token.value : undefined) : token.value[theme];

const themed = [...tokens.color.tokens, ...(tokens.shadow?.tokens ?? [])];
const lines = [`/* ${tokens.name}. Generated from tokens.json. Do not edit by hand. */`, ""];

const scheme = (id) => tokens.color.themes.find((t) => t.id === id)?.colorScheme;
lines.push(`:root, [data-theme="${first}"] {`);
if (scheme(first)) lines.push(`  color-scheme: ${scheme(first)};`);
for (const t of themed) {
  const v = valueFor(t, first);
  if (v) lines.push(`  ${cssName(t.name)}: ${resolve(v)};`);
}
lines.push("}", "");

for (const theme of rest) {
  lines.push(`[data-theme="${theme}"] {`);
  if (scheme(theme)) lines.push(`  color-scheme: ${scheme(theme)};`);
  for (const t of themed) {
    const v = valueFor(t, theme);
    if (v && v !== valueFor(t, first)) lines.push(`  ${cssName(t.name)}: ${resolve(v)};`);
  }
  lines.push("}", "");
}

lines.push(":root {");
for (const [key, family] of Object.entries(tokens)) {
  if (["name", "version", "meta", "color", "type", "shadow"].includes(key)) continue;
  for (const t of family.tokens ?? []) lines.push(`  ${cssName(t.name)}: ${t.value};`);
}
for (const [key, stack] of Object.entries(tokens.type.families)) lines.push(`  --font-${key}: ${stack};`);
lines.push("}", "");

for (const group of tokens.type.groups) {
  for (const s of group.styles) {
    const family = s.family ?? group.family;
    lines.push(
      `.${s.name} { font-family: var(--font-${family}); font-size: ${s.fontSize}; line-height: ${s.lineHeight}; font-weight: ${s.fontWeight};${s.letterSpacing ? ` letter-spacing: ${s.letterSpacing};` : ""} }`,
    );
  }
}

writeFileSync(out, lines.join("\n") + "\n");
console.log(`wrote ${out}`);
