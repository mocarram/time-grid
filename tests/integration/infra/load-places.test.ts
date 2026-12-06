import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { PLACES_URL } from "@data/places-file";
import { loadPlaces, resetPlacesCache } from "@infra/places/load";
import { afterEach, describe, expect, it, vi } from "vitest";

const dir = join(process.cwd(), "public/data");
const body = readFileSync(join(dir, readdirSync(dir).find((f) => f.startsWith("places."))!), "utf8");
const ok = (text: string, status = 200) => vi.fn(async () => new Response(text, { status }));

afterEach(() => resetPlacesCache());

describe("loadPlaces", () => {
  it("fetches the hashed file once, without cookies, and shares the index", async () => {
    const fetcher = ok(body);
    const [a, b] = await Promise.all([loadPlaces(fetcher), loadPlaces(fetcher)]);
    expect(a).toBe(b);
    expect(fetcher).toHaveBeenCalledOnce();
    expect(fetcher).toHaveBeenCalledWith(PLACES_URL, { credentials: "omit" });
    expect(PLACES_URL).toMatch(/^\/data\/places\.[0-9a-f]{10}\.json$/);
    expect(a.places.length).toBeGreaterThan(5000);
  });

  it("rejects a malformed file and can retry (negative)", async () => {
    await expect(loadPlaces(ok(JSON.stringify({ v: 2, places: "nope" })))).rejects.toThrow();
    await expect(loadPlaces(ok("not json"))).rejects.toThrow();
    await expect(loadPlaces(ok(body))).resolves.toBeTruthy();
  });

  it("rejects an HTTP error (negative)", async () => {
    await expect(loadPlaces(ok("", 404))).rejects.toThrow(/404/);
  });

  it("rejects oversized names that could break the layout (edge)", async () => {
    const bad = JSON.parse(body);
    bad.places[0][0] = "x".repeat(81);
    await expect(loadPlaces(ok(JSON.stringify(bad)))).rejects.toThrow();
  });
});
