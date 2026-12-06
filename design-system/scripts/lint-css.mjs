#!/usr/bin/env node
// Keeps the component CSS and previews on the design system.
//
//   node design-system/scripts/lint-css.mjs        (exit code 1 on any error)
//
// bundle.css: no raw colours, no raw font sizes or radii, no raw durations
// outside the motion block, spacing only from tokens, every var() defined,
// and the --type-* shorthands identical to the type styles in tokens.json.
// Previews: every tg-* class exists, tones and accents are known values,
// no raw colours.
// The app: no CSS redefines a token's custom property (shadcn's --accent once
// did), every tg-* class used in code exists, no class takes a colour from
// Tailwind's palette or a literal, and design-system/index.ts lists the same
// tones and hues as bundle.css.

import { existsSync,readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const tokens = JSON.parse(readFileSync(join(root, "tokens.json"), "utf8"));
const cssRaw = readFileSync(join(root, "components", "bundle.css"), "utf8");
const css = cssRaw.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " ")); // keep line numbers
const errors = [];
const warnings = [];
const lineOf = (i) => css.slice(0, i).split("\n").length;
const err = (i, msg) => errors.push(`bundle.css:${lineOf(i)}  ${msg}`);

// Token names, and names this file may declare itself.
const tokenNames = new Set();
for (const fam of Object.values(tokens)) if (fam && Array.isArray(fam.tokens)) fam.tokens.forEach((t) => tokenNames.add(t.name));
const families = Object.keys(tokens.type.families).map((k) => `font-${k}`);
const declared = new Set([...css.matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1].slice(2)));
const PRIVATE = /^(type|duration|ease|tone|tile)-|^stage-max$|^dial-index$/;

// 1. Raw colours.
for (const m of css.matchAll(/#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch)\(/g)) err(m.index, `raw colour "${m[0]}": use a colour token`);

// 2. Type: only --type-* shorthands; no loose sizes.
for (const m of css.matchAll(/(?<![-\w])font\s*:\s*([^;]+);/g)) if (!/^var\(--type-[a-z0-9-]+\)$/.test(m[1].trim())) err(m.index, `font: "${m[1].trim()}": use var(--type-<style>)`);
for (const m of css.matchAll(/(?<![-\w])(font-size|line-height)\s*:/g)) err(m.index, `${m[1]}: set type with font: var(--type-<style>)`);

// 3. --type-* match tokens.json exactly.
const styles = tokens.type.groups.flatMap((g) => g.styles.map((s) => ({ ...s, family: s.family ?? g.family })));
const typeDecl = new Map([...css.matchAll(/--type-([a-z0-9-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], { value: m[2].trim(), index: m.index }]));
for (const s of styles) {
  const want = `${s.fontWeight} ${s.fontSize}/${typeof s.lineHeight === "number" ? s.lineHeight : s.lineHeight} var(--font-${s.family})`;
  const got = typeDecl.get(s.name);
  if (!got) errors.push(`bundle.css  missing --type-${s.name} for type style "${s.name}" (${want})`);
  else if (got.value !== want) err(got.index, `--type-${s.name} is "${got.value}", tokens.json says "${want}"`);
}
for (const [name, d] of typeDecl) if (!styles.some((s) => s.name === name)) err(d.index, `--type-${name} has no type style in tokens.json`);

// 4. Radii.
for (const m of css.matchAll(/border-radius\s*:\s*([^;]+);/g)) if (!/^(0|var\(--radius-[a-z0-9-]+\))$/.test(m[1].trim())) err(m.index, `border-radius "${m[1].trim()}": use a radius token`);

// 5. Durations only in the motion block (lines declaring --duration-*).
for (const m of css.matchAll(/(?<![\w.-])\d*\.?\d+m?s\b/g)) {
  const line = css.slice(css.lastIndexOf("\n", m.index) + 1, css.indexOf("\n", m.index));
  if (!/--duration-[a-z]+\s*:/.test(line)) err(m.index, `raw duration "${m[0]}": use var(--duration-*)`);
}

// 6. Spacing: padding, margin and gap from tokens (hairline 1-2px allowed).
for (const m of css.matchAll(/(?<![-\w])(padding(?:-[a-z]+)?|margin(?:-[a-z]+)?|(?:row-|column-)?gap)\s*:\s*([^;]+);/g)) {
  const bad = m[2].replace(/var\([^)]*\)|calc\([^;]*\)/g, "").match(/-?\d*\.?\d+px/g)?.filter((v) => !["0px", "1px", "2px", "-1px"].includes(v));
  if (bad?.length) err(m.index, `${m[1]} uses ${bad.join(", ")}: use space tokens`);
}

// 7. Every var() is defined.
for (const m of css.matchAll(/var\(--([a-z0-9-]+)/g)) {
  const n = m[1];
  if (!tokenNames.has(n) && !families.includes(n) && !declared.has(n) && !PRIVATE.test(n)) err(m.index, `var(--${n}) is not a token or a declared property`);
}

// Previews.
const compDir = join(root, "components");
const comps = readdirSync(compDir).filter((d) => existsSync(join(compDir, d, "preview.html")));
const cssClasses = new Set([...cssRaw.matchAll(/\.(tg-[a-z0-9_-]+)/g)].map((m) => m[1]));
const typeClasses = new Set(styles.map((s) => s.name));
// Tones and hues are whatever bundle.css styles.
const TONES = new Set([...cssRaw.matchAll(/\[data-tone="([a-z]+)"\]\s*\{/g)].map((m) => m[1]));
const HUES = new Set([...cssRaw.matchAll(/\[data-accent="([a-z]+)"\]\s*\{/g)].map((m) => m[1]));
let previewText = "";
for (const c of comps) {
  const html = readFileSync(join(compDir, c, "preview.html"), "utf8");
  previewText += html;
  const perr = (msg) => errors.push(`${c}/preview.html  ${msg}`);
  if (!/^<!-- @dsCard\b[^>]*height=\d+/.test(html)) perr("line 1 must be the @dsCard marker with a height");
  const body = html.replace(/<style>[\s\S]*?<\/style>/g, "").replace(/<!--[\s\S]*?-->/g, "");
  for (const m of body.matchAll(/#[0-9a-fA-F]{6}\b|\brgba?\(/g)) perr(`raw colour "${m[0]}"`);
  for (const m of body.matchAll(/class="([^"]+)"/g))
    for (const cls of m[1].split(/\s+/))
      if (cls.startsWith("tg-") && !cssClasses.has(cls)) perr(`class "${cls}" is not in bundle.css`);
      else if (!cls.startsWith("tg-") && cls && !typeClasses.has(cls) && c !== "Cover") warnings.push(`${c}/preview.html  class "${cls}" is neither a component nor a type style`);
  for (const m of body.matchAll(/data-tone="([^"]+)"/g)) if (!TONES.has(m[1])) perr(`unknown tone "${m[1]}"`);
  for (const m of body.matchAll(/data-accent="([^"]+)"/g)) if (!HUES.has(m[1])) perr(`unknown workspace hue "${m[1]}"`);
  if (/data-intent=/.test(body)) perr("data-intent is retired: use data-tone");
}

// The app.
const repo = join(root, "..");
const APP_DIRS = ["app", "components", "hooks", "lib", "src"].map((d) => join(repo, d)).filter((d) => existsSync(d));
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? (e.name === "node_modules" || e.name.startsWith(".") ? [] : walk(join(dir, e.name))) : [join(dir, e.name)]);
const appFiles = APP_DIRS.flatMap(walk);
const rel = (f) => f.slice(repo.length + 1);
for (const f of appFiles.filter((f) => f.endsWith(".css"))) {
  const text = readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  for (const m of text.matchAll(/(?<![\w-])--([a-z0-9-]+)\s*:/g))
    if (tokenNames.has(m[1]) && m[1] !== "font-sans") errors.push(`${rel(f)}:${text.slice(0, m.index).split("\n").length}  redefines --${m[1]}, a design-system token: rename it`);
}
const PALETTE = "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|white|black";
const PALETTE_CLASS = new RegExp(`(?<![\\w-])(?:[a-z-]+:)*(?:bg|text|border(?:-[trblxy])?|ring|ring-offset|outline|divide|fill|stroke|from|via|to|shadow|accent|caret|decoration|placeholder)-(?:${PALETTE})(?:-\\d{2,3})?(?:\\/\\d+)?(?![\\w-])`, "g");
for (const f of appFiles.filter((f) => /\.(tsx|ts|jsx|js)$/.test(f))) {
  const text = readFileSync(f, "utf8");
  for (const m of text.matchAll(/(?<![\w-])(tg-[a-z0-9]+(?:(?:-|__|--)[a-z0-9]+)*)/g))
    if (!cssClasses.has(m[1])) errors.push(`${rel(f)}:${text.slice(0, m.index).split("\n").length}  class "${m[1]}" is not in bundle.css`);
  for (const m of text.matchAll(/(?<![\w-])(?:data-)?tone=(?:"([a-z]+)"|\{["']([a-z]+)["']\})/g)) {
    const tone = m[1] ?? m[2];
    if (!TONES.has(tone)) errors.push(`${rel(f)}:${text.slice(0, m.index).split("\n").length}  unknown tone "${tone}"`);
  }
  // Colours come from the design system, never Tailwind's palette or a literal.
  for (const m of text.matchAll(PALETTE_CLASS)) errors.push(`${rel(f)}:${text.slice(0, m.index).split("\n").length}  "${m[0]}" uses Tailwind's palette: use a design-system class or a tg-* colour`);
  for (const m of text.matchAll(/(?<![\w-])(?:bg|text|border|ring|fill|stroke|shadow)-\[(?:#|rgba?\(|hsla?\()/g)) errors.push(`${rel(f)}:${text.slice(0, m.index).split("\n").length}  "${m[0]}…" is a raw colour: use a token`);
}
const indexTs = join(root, "index.ts");
if (existsSync(indexTs)) {
  const src = readFileSync(indexTs, "utf8");
  const list = (name) => new Set((new RegExp(`${name}\\s*=\\s*\\[([^\\]]*)\\]`).exec(src)?.[1] ?? "").match(/[a-z]+/g) ?? []);
  const same = (a, b) => a.size === b.size && [...a].every((x) => b.has(x));
  if (!same(list("TONES"), TONES)) errors.push(`index.ts  TONES [${[...list("TONES")]}] differ from bundle.css [${[...TONES]}]`);
  if (!same(list("WORKSPACE_HUES"), HUES)) errors.push(`index.ts  WORKSPACE_HUES [${[...list("WORKSPACE_HUES")]}] differ from bundle.css [${[...HUES]}]`);
}

// Tokens nothing uses (the app may still need some: listed, not failed).
const APP_ONLY = new Set(["size-container", "z-content", "z-overlay"]);
const usedAnywhere = cssRaw + previewText;
for (const n of tokenNames) if (!APP_ONLY.has(n) && !usedAnywhere.includes(`--${n})`) && !usedAnywhere.includes(`--${n},`)) {
  const aliased = tokens.color.tokens.some((t) => JSON.stringify(t.value).includes(`{${n}}`));
  if (!aliased) warnings.push(`token "${n}" is not used by any component or preview`);
}

for (const w of warnings) console.log(`warn   ${w}`);
for (const e of errors) console.log(`error  ${e}`);
console.log(errors.length ? `\n${errors.length} error(s).` : `\nNo errors${warnings.length ? `, ${warnings.length} warning(s)` : ""}. ${comps.length} previews and ${appFiles.length} app files checked.`);
process.exit(errors.length ? 1 : 0);
