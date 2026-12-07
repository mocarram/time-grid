import { isSameOrigin, rateLimit, readJson } from "@infra/http/guard";
import RedisMock from "ioredis-mock";
import { afterEach, describe, expect, it, vi } from "vitest";

const req = (headers: Record<string, string>, body?: BodyInit) =>
  new Request("https://timegrid.app/api/user-data", { method: "POST", headers, body, ...(body instanceof ReadableStream ? { duplex: "half" } : {}) } as RequestInit);

describe("isSameOrigin", () => {
  it("accepts the app's own origin and same-origin fetches", () => {
    expect(isSameOrigin(req({ origin: "https://timegrid.app" }))).toBe(true);
    expect(isSameOrigin(req({ "sec-fetch-site": "same-origin" }))).toBe(true);
    expect(isSameOrigin(req({}))).toBe(true);
  });

  it("refuses another site (forbidden)", () => {
    expect(isSameOrigin(req({ origin: "https://evil.example" }))).toBe(false);
    expect(isSameOrigin(req({ origin: "null" }))).toBe(false);
    expect(isSameOrigin(req({ "sec-fetch-site": "cross-site" }))).toBe(false);
  });
});

describe("readJson", () => {
  it("parses a JSON body", async () => {
    await expect(readJson(req({ "content-type": "application/json" }, '{"a":1}'), 100)).resolves.toEqual({ ok: true, value: { a: 1 } });
  });

  it("refuses other content types (forms cannot pass a preflight) (forbidden)", async () => {
    await expect(readJson(req({ "content-type": "text/plain" }, "{}"), 100)).resolves.toMatchObject({ ok: false, status: 415 });
  });

  it("refuses a body over the cap even without Content-Length (limit)", async () => {
    const stream = new ReadableStream({
      start(c) {
        for (let i = 0; i < 5; i++) c.enqueue(new TextEncoder().encode("x".repeat(40)));
        c.close();
      },
    });
    await expect(readJson(req({ "content-type": "application/json" }, stream), 100)).resolves.toMatchObject({ ok: false, status: 413 });
  });

  it("answers 400, not 500, for malformed JSON (invalid)", async () => {
    await expect(readJson(req({ "content-type": "application/json" }, "{nope"), 100)).resolves.toMatchObject({ ok: false, status: 400 });
  });
});

describe("rateLimit", () => {
  it("allows up to the limit in a window, then asks to retry (limit)", async () => {
    const redis = new RedisMock();
    for (let i = 0; i < 3; i++) expect(await rateLimit(redis as never, "k", 3, 60)).toEqual({ ok: true });
    const fourth = await rateLimit(redis as never, "k", 3, 60);
    expect(fourth.ok).toBe(false);
    expect(!fourth.ok && fourth.retryAfter).toBeGreaterThan(0);
  });

  it("fails open without Redis (fallback)", async () => {
    await expect(rateLimit(null, "k", 1, 60)).resolves.toEqual({ ok: true });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("does not reset at a window boundary, so a burst cannot double the limit (limit)", async () => {
    const redis = new RedisMock();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-07T10:00:59Z"));
    for (let i = 0; i < 3; i++) expect(await rateLimit(redis as never, "burst", 3, 60)).toEqual({ ok: true });
    vi.setSystemTime(new Date("2026-12-07T10:01:01Z"));
    expect((await rateLimit(redis as never, "burst", 3, 60)).ok).toBe(false);
    // A full window later the earlier burst no longer counts.
    vi.setSystemTime(new Date("2026-12-07T10:02:30Z"));
    expect(await rateLimit(redis as never, "burst", 3, 60)).toEqual({ ok: true });
  });

  it("gives every counter an expiry (edge)", async () => {
    const redis = new RedisMock();
    await rateLimit(redis as never, "ttl", 3, 60);
    const keys = await redis.keys("tg:rl:ttl:*");
    expect(keys).toHaveLength(1);
    expect(await redis.ttl(keys[0]!)).toBeGreaterThan(0);
  });
});
