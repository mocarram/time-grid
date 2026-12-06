/**
 * The settings Kinde refuses to start without. A deploy that lacks them (a
 * preview, a fork, a local checkout) still builds and runs: the clock works,
 * sign-in and cloud sync are simply not offered. The home page is static, so
 * it reads these at build time: set them before building.
 */
export const KINDE_REQUIRED = [
  "KINDE_ISSUER_URL",
  "KINDE_CLIENT_ID",
  "KINDE_CLIENT_SECRET",
  "KINDE_SITE_URL",
] as const;

export function authConfigured(
  env: Record<string, string | undefined> = process.env
): boolean {
  return KINDE_REQUIRED.every(name => Boolean(env[name]?.trim()));
}
