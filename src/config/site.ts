// Server-only: where the site lives, for canonical links, the sitemap and
// social cards. Vercel sets VERCEL_PROJECT_PRODUCTION_URL in every deployment,
// previews included, so a preview points search engines at production.
const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const SITE_URL = new URL(
  process.env.NEXT_PUBLIC_SITE_URL ||
    (productionHost ? `https://${productionHost}` : "http://localhost:3000")
);

/** Only production is indexed; previews and local builds ask robots to stay out. */
export const INDEXABLE = process.env.VERCEL_ENV === "production";

export const SITE_NAME = "TimeGrid";
export const SITE_TITLE = "TimeGrid: time across your team's cities";
export const SITE_DESCRIPTION =
  "Compare times across your team's cities, with daylight saving handled for you. Find a meeting time that suits everyone. Works offline.";
