/* TimeGrid service worker. Hand-written on purpose: small and auditable.
 *
 * - The page shell ("/") is network-first, falling back to the cached copy
 *   offline (share links included: the page reads them from its own URL).
 * - Build assets (/_next/static, content-hashed), the place list (hashed) and
 *   icons are cache-first.
 * - /api/* is never cached or touched: user data and sign-in always go to the
 *   network. Only same-origin GET requests with a 200 "basic" response are
 *   stored.
 *
 * The page registers /sw.js?v=<build>&p=<places url>; a new build is a new
 * script URL, so the browser installs it and old page caches are dropped.
 */

const params = new URL(self.location.href).searchParams;
const VERSION = (params.get("v") || "dev").replace(/[^\w.-]/g, "").slice(0, 40);
const PLACES_RE = /^\/data\/places\.[0-9a-f]{10}\.json$/;
const PLACES = PLACES_RE.test(params.get("p") || "") ? params.get("p") : null;
const PAGES = `tg-pages-${VERSION}`;
const ASSETS = "tg-assets-v1";
const SHELL = "/";
const MAX_ASSETS = 300;
// Small files every screen uses; versioned with the page.
const PAGE_FILES = ["/icon.svg", "/favicon.ico", "/manifest.webmanifest"];
const STATIC_RE = /^\/_next\/static\/[\w\-./~%]+$/;
const NAVIGATION_TIMEOUT_MS = 4000;

const isCacheable = (res) => res && res.ok && res.status === 200 && res.type === "basic";

/** Same-origin build file paths only; anything else is ignored. */
const staticPaths = (urls) =>
  urls
    .map((u) => {
      try {
        const url = new URL(u, self.location.origin);
        return url.origin === self.location.origin && STATIC_RE.test(url.pathname) && !url.pathname.includes("..")
          ? url.pathname
          : null;
      } catch {
        return null;
      }
    })
    .filter(Boolean)
    .slice(0, MAX_ASSETS);

async function cacheMissing(paths) {
  const assets = await caches.open(ASSETS);
  for (const path of new Set(paths)) {
    if (await assets.match(path)) continue;
    try {
      const res = await fetch(path);
      if (isCacheable(res)) await assets.put(path, res);
    } catch {
      // Offline or gone: it is fetched again on next use.
    }
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const pages = await caches.open(PAGES);
      const shell = await fetch(new Request(SHELL, { cache: "reload" }));
      if (!isCacheable(shell)) throw new Error("shell unavailable");
      // The scripts, styles and fonts the shell names, so it opens offline.
      const html = await shell.clone().text();
      await pages.put(SHELL, shell);
      await cacheMissing(staticPaths([...html.matchAll(/["'(](\/_next\/static\/[^"'()\\\s>]+)/g)].map((m) => m[1])));
      for (const file of PAGE_FILES) {
        const res = await fetch(file).catch(() => null);
        if (isCacheable(res)) await pages.put(file, res);
      }
      if (PLACES) {
        const assets = await caches.open(ASSETS);
        if (!(await assets.match(PLACES))) {
          const res = await fetch(PLACES);
          if (isCacheable(res)) await assets.put(PLACES, res);
        }
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith("tg-pages-") && name !== PAGES) await caches.delete(name);
      }
      // Keep the asset cache bounded: oldest entries go first.
      const assets = await caches.open(ASSETS);
      const keys = await assets.keys();
      for (const req of keys.slice(0, Math.max(0, keys.length - MAX_ASSETS))) await assets.delete(req);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || req.headers.has("range")) return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (req.mode === "navigate") {
    event.respondWith(networkFirstPage(req, url));
  } else if (PAGE_FILES.includes(url.pathname)) {
    event.respondWith(cacheFirst(req, PAGES));
  } else if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || PLACES_RE.test(url.pathname)) {
    event.respondWith(cacheFirst(req));
  }
});

async function networkFirstPage(req, url) {
  const pages = await caches.open(PAGES);
  const network = fetch(req).then(async (res) => {
    if (url.pathname === SHELL && isCacheable(res)) await pages.put(SHELL, res.clone());
    return res;
  });
  const cached = await pages.match(SHELL);
  if (!cached) return network;
  // A slow connection should not hold the app hostage: after a few seconds,
  // show the cached shell (the network copy still refreshes the cache).
  const timeout = new Promise((resolve) => setTimeout(() => resolve(cached), NAVIGATION_TIMEOUT_MS));
  return Promise.race([network.catch(() => cached), timeout]);
}

async function cacheFirst(req, name = ASSETS) {
  const assets = await caches.open(name);
  const hit = await assets.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (isCacheable(res)) await assets.put(req, res.clone());
  return res;
}

// The page lists the build files it loaded before this worker took control.
self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || data.type !== "cache-assets" || !Array.isArray(data.urls)) return;
  event.waitUntil(cacheMissing(staticPaths(data.urls)));
});
