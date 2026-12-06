// Tailwind preset generated from design-system/tokens.json.
//
// Every token becomes a Tailwind theme key under a `tg` prefix, pointing at
// its CSS variable, so utilities stay on the design system and follow the
// theme (data-theme on <html>):
//
//   bg-tg-surface-card   text-tg-text-muted   border-tg-border-control
//   rounded-tg-control   shadow-tg-card       backdrop-blur-tg-card
//   text-tg-label        font-tg-mono         z-tg-fab
//   h-tg-control-md      w-tg-icon            opacity-tg-disabled
//   duration-tg-quick    ease-tg-out
//
// The prefix keeps these apart from shadcn's own keys (accent, card, border)
// until the shadcn variables are mapped onto the tokens.
//
// Spacing is not remapped: Tailwind's default steps 1, 1.5, 2, 3, 4, 6, 8, 12
// are exactly space-1 to space-12. Use only those.
//
// Values are var() references, so Tailwind's opacity modifiers (bg-tg-x/50)
// do not apply. That is deliberate: alphas live in the tokens.

import type { Config } from "tailwindcss";

import tokens from "./tokens.json";

type Token = { name: string; value: unknown };
type Family = { tokens: Token[] } | undefined;

const fam = (key: string): Token[] =>
  ((tokens as unknown as Record<string, Family>)[key]?.tokens ?? []) as Token[];

/** { "<name without prefix>": "var(--<name>)" } */
const vars = (key: string, strip = "") =>
  Object.fromEntries(
    fam(key).map((t) => [`tg-${t.name.replace(strip, "")}`, `var(--${t.name})`]),
  );

const colors = Object.fromEntries(
  tokens.color.tokens.map((t) => [t.name, `var(--${t.name})`]),
);

type FontSizeEntry = [string, { lineHeight: string; fontWeight: string; letterSpacing?: string }];

const fontSize: Record<string, FontSizeEntry> = Object.fromEntries(
  tokens.type.groups.flatMap((g) =>
    g.styles.map((s): [string, FontSizeEntry] => [
      `tg-${s.name}`,
      [
        s.fontSize,
        {
          lineHeight: String(s.lineHeight),
          fontWeight: String(s.fontWeight),
          ...("letterSpacing" in s && s.letterSpacing ? { letterSpacing: s.letterSpacing } : {}),
        },
      ],
    ]),
  ),
);

const sizes = vars("size", "size-");

const preset = {
  // Required by the Config type; the app's tailwind.config.ts lists the real content.
  content: [],
  theme: {
    extend: {
      colors: { tg: colors },
      borderRadius: vars("radius", "radius-"),
      boxShadow: vars("shadow", "shadow-"),
      backdropBlur: vars("blur", "blur-"),
      zIndex: vars("zIndex", "z-"),
      opacity: vars("opacity", "opacity-"),
      width: sizes,
      height: sizes,
      minWidth: sizes,
      minHeight: sizes,
      maxWidth: sizes,
      fontSize,
      fontFamily: Object.fromEntries(
        Object.keys(tokens.type.families).map((k) => [`tg-${k}`, `var(--font-${k})`]),
      ),
      // Motion is declared in components/bundle.css, not tokens.json.
      transitionDuration: {
        "tg-quick": "var(--duration-quick)",
        "tg-base": "var(--duration-base)",
        "tg-slow": "var(--duration-slow)",
      },
      transitionTimingFunction: { "tg-out": "var(--ease-out)" },
    },
  },
} satisfies Config;

export default preset;
