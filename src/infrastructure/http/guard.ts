// Request checks for the authenticated API routes (server only).

import type { Redis } from "ioredis";

import { logger } from "../logger/index";

const log = logger.scoped("http.guard");

/**
 * Cross-site request check for state-changing methods. Browsers send Origin on
 * POST and DELETE; a different origin, or Sec-Fetch-Site saying cross-site,
 * is refused. Clients that send neither (no browser, so no ambient cookies
 * worth forging) pass, and still need a session.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (origin) return origin === new URL(request.url).origin;
  const site = request.headers.get("sec-fetch-site");
  return !site || site === "same-origin" || site === "none";
}

export type JsonBody = { ok: true; value: unknown } | { ok: false; status: 400 | 413 | 415; error: string };

/** Read a JSON body of at most `maxBytes`, counting bytes as they arrive (chunked bodies too). */
export async function readJson(request: Request, maxBytes: number): Promise<JsonBody> {
  const type = request.headers.get("content-type") ?? "";
  if (!/^application\/json(;|$)/i.test(type)) return { ok: false, status: 415, error: "unsupported_media_type" };
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) return { ok: false, status: 413, error: "payload_too_large" };
  const reader = request.body?.getReader();
  if (!reader) return { ok: false, status: 400, error: "empty_body" };
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      return { ok: false, status: 413, error: "payload_too_large" };
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    bytes.set(c, at);
    at += c.byteLength;
  }
  try {
    return { ok: true, value: JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)) };
  } catch {
    return { ok: false, status: 400, error: "invalid_json" };
  }
}

export type RateLimit = { ok: true } | { ok: false; retryAfter: number };

/**
 * Sliding-window limit per key in Redis: this window's count plus the share of
 * the last window still inside the past `windowSeconds`, so a burst across a
 * window boundary cannot double the limit. Counting and expiry go in one
 * transaction, so no counter outlives its window. Fails open when Redis is
 * down: the routes that need Redis report that themselves.
 */
export async function rateLimit(redis: Redis | null, key: string, limit: number, windowSeconds: number): Promise<RateLimit> {
  if (!redis) return { ok: true };
  const now = Date.now() / 1000;
  const window = Math.floor(now / windowSeconds);
  const elapsed = (now % windowSeconds) / windowSeconds;
  const current = `tg:rl:${key}:${window}`;
  try {
    const replies = await redis.multi().incr(current).expire(current, windowSeconds * 2).get(`tg:rl:${key}:${window - 1}`).exec();
    const count = Number(replies?.[0]?.[1] ?? 0);
    const previous = Number(replies?.[2]?.[1] ?? 0);
    if (count + previous * (1 - elapsed) > limit) return { ok: false, retryAfter: Math.ceil(windowSeconds * (1 - elapsed)) };
    return { ok: true };
  } catch (e) {
    log.warn("rate limit unavailable", { error: String(e) });
    return { ok: true };
  }
}
