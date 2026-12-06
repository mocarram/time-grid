import { SETTINGS_KEY, type ThemePreference } from "@schemas/settings";

import type { Theme } from "@/design-system";

/** Each theme's `bg` token, for the browser's theme-color. */
const THEME_COLOR: Record<Theme, string> = {
  midnight: "#0f172a",
  daylight: "#f1f5f9",
};

const prefersLight = () =>
  typeof matchMedia === "function" &&
  matchMedia("(prefers-color-scheme: light)").matches;

export function resolveTheme(pref: ThemePreference): Theme {
  if (pref === "system") return prefersLight() ? "daylight" : "midnight";
  return pref;
}

export function applyTheme(pref: ThemePreference): void {
  const theme = resolveTheme(pref);
  document.documentElement.dataset.theme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", THEME_COLOR[theme]);
}

/**
 * Runs in <head> before the page paints, so a saved theme never flashes the
 * default first. Plain ES5 with no inputs beyond localStorage; its hash goes
 * into the Content-Security-Policy.
 */
export const THEME_SCRIPT = `(function(){try{var p=JSON.parse(localStorage.getItem(${JSON.stringify(SETTINGS_KEY)})||"{}").theme;if(p==="system")p=matchMedia("(prefers-color-scheme: light)").matches?"daylight":"midnight";if(p==="daylight")document.documentElement.dataset.theme="daylight"}catch(e){}})();`;
