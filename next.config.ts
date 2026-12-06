import type { NextConfig } from "next";

// Names this build for the service worker: a new build is a new worker URL.
const BUILD_ID =
  process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) ||
  `local-${Date.now().toString(36)}`;
const isDev = process.env.NODE_ENV !== "production";

/** Kinde's own origin, in case its browser SDK talks to it directly. */
const kindeOrigin = (() => {
  try {
    return process.env.KINDE_ISSUER_URL
      ? new URL(process.env.KINDE_ISSUER_URL).origin
      : "";
  } catch {
    return "";
  }
})();

// Everything comes from this site. Scripts need 'unsafe-inline' because Next
// writes its page data as inline scripts; the alternative, a per-request
// nonce, would make every page render on the server instead of being static.
// The app renders no HTML from user input (React escapes text), and the one
// inline script of ours (the theme) has no inputs.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self'${kindeOrigin ? ` ${kindeOrigin}` : ""}${isDev ? " ws:" : ""}`,
  `frame-src 'self'${kindeOrigin ? ` ${kindeOrigin}` : ""}`,
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Share links carry the view in the query; other sites only see our origin.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value:
      "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  env: { NEXT_PUBLIC_BUILD_ID: BUILD_ID },
  images: { unoptimized: true },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        // The place list's name carries its content hash, so a copy never goes stale.
        source: "/data/:file(places\\.[0-9a-f]{10}\\.json)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        // The browser must always see the latest worker.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache" },
          { key: "Content-Type", value: "text/javascript; charset=utf-8" },
        ],
      },
    ];
  },
};

export default nextConfig;
