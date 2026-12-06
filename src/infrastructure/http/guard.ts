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
 * Fixed-window limit per key in Redis. Fails open when Redis is down: the
 * routes that need Redis report that themselves.
 */
export async function rateLimit(redis: Redis | null, key: string, limit: number, windowSeconds: number): Promise<RateLimit> {
  if (!redis) return { ok: true };
  const window = Math.floor(Date.now() / 1000 / windowSeconds);
  const k = `tg:rl:${key}:${window}`;
  try {
    const count = await redis.incr(k);
    if (count === 1) await redis.expire(k, windowSeconds);
    if (count > limit) return { ok: false, retryAfter: windowSeconds - (Math.floor(Date.now() / 1000) % windowSeconds) };
    return { ok: true };
  } catch (e) {
    log.warn("rate limit unavailable", { error: String(e) });
    return { ok: true };
  }
}
