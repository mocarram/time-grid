import type { Config } from "tailwindcss";

import designSystem from "./design-system/tailwind-preset";

// Theme keys come from the design system (tg-* keys, see the preset). Use
// those or Tailwind's layout utilities; colours never come from Tailwind's
// own palette (npm run ds:check enforces it).
const config = {
  presets: [designSystem],
  content: ["./app/**/*.{ts,tsx,mdx}", "./src/**/*.{ts,tsx,mdx}"],
  // Animations come from tw-animate-css, imported in app/globals.css.
  plugins: [],
} satisfies Config;

export default config;
