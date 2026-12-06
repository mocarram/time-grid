"use client";

import { PLACES_URL } from "@data/places-file";
import { useEffect } from "react";

const WARM_DELAY_MS = 10_000;

const idle = (fn: () => void): void => {
  if (typeof window.requestIdleCallback === "function")
    window.requestIdleCallback(fn, { timeout: 5000 });
  else setTimeout(fn, 2000);
};

/**
 * Registers the offline service worker (production builds only). Once it is
 * active, `warm` loads on-demand code through it, and the page hands it the
 * build files it already loaded, which the worker could not see on this first
 * visit.
 */
export function useServiceWorker(warm?: () => void): void {
  useEffect(() => {
    if (
      process.env.NODE_ENV !== "production" ||
      !("serviceWorker" in navigator)
    )
      return;
    const build = process.env.NEXT_PUBLIC_BUILD_ID ?? "dev";
    const url = `/sw.js?v=${encodeURIComponent(build)}&p=${encodeURIComponent(PLACES_URL)}`;
    let cancelled = false;
    const start = async () => {
      try {
        await navigator.serviceWorker.register(url, {
          scope: "/",
          updateViaCache: "none",
        });
        const registration = await navigator.serviceWorker.ready;
        if (cancelled) return;
        // Offline readiness is not urgent: wait until the page has settled.
        await new Promise(resolve => setTimeout(resolve, WARM_DELAY_MS));
        if (cancelled) return;
        idle(() => {
          warm?.();
          // Give the warm-up requests a moment, then list everything loaded.
          window.setTimeout(() => {
            const urls = performance
              .getEntriesByType("resource")
              .map(e => e.name)
              .filter(u => u.startsWith(`${location.origin}/_next/static/`));
            registration.active?.postMessage({ type: "cache-assets", urls });
          }, 3000);
        });
      } catch {
        // No offline support in this browser session; the app still works.
      }
    };
    // After load, so it never competes with the first paint.
    if (document.readyState === "complete") void start();
    else window.addEventListener("load", () => void start(), { once: true });
    return () => {
      cancelled = true;
    };
  }, [warm]);
}
