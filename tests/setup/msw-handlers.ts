import type { RequestHandler } from "msw";

// Default handlers. The app no longer calls third-party lookups; tests that
// need an endpoint (user data) add it with server.use(). Anything unhandled
// fails the test (onUnhandledFrame: "error" in vitest.setup.ts).
export const handlers: RequestHandler[] = [];
