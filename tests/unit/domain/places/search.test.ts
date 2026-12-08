import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import {
  buildIndex,
  fold,
  type PlacesFile,
  searchPlaces,
  zoneCity,
} from "@domain/places/search";
import { describe, expect, it } from "vitest";

// The real generated file, so the tests also check the data.
const dir = join(process.cwd(), "public/data");
const file = readdirSync(dir).find(f => /^places\.[0-9a-f]+\.json$/.test(f))!;
const data = JSON.parse(readFileSync(join(dir, file), "utf8")) as PlacesFile;
const index = buildIndex(data, ["Etc/UTC"]);

const first = (q: string) => {
  const hit = searchPlaces(index, q)[0];
  return hit?.kind === "place"
    ? `${hit.place.name}, ${hit.place.countryCode}, ${hit.place.zone}`
    : hit?.kind === "zone"
      ? `zone ${hit.zone}`
      : undefined;
};

describe("fold", () => {
  it("strips accents, case and punctuation", () => {
    expect(fold("São Paulo")).toBe("sao paulo");
    expect(fold("Łódź")).toBe("lodz");
    expect(fold("  Saint-Étienne ")).toBe("saint etienne");
    expect(fold("Europe/Berlin")).toBe("europe berlin");
  });
});

describe("searchPlaces", () => {
  it("finds a city by name, the most populous first", () => {
    expect(first("dhaka")).toBe("Dhaka, BD, Asia/Dhaka");
    expect(first("mumbai")).toBe("Mumbai, IN, Asia/Kolkata");
    expect(first("new york")).toMatch(/^New York City, US, America\/New_York$/);
  });

  it("matches without accents", () => {
    expect(first("sao paulo")).toBe("São Paulo, BR, America/Sao_Paulo");
    expect(first("lodz")).toBe("Łódź, PL, Europe/Warsaw");
  });

  it("narrows by country, code, alias or region", () => {
    expect(first("paris france")).toBe("Paris, FR, Europe/Paris");
    expect(first("paris, fr")).toBe("Paris, FR, Europe/Paris");
    expect(first("london uk")).toBe("London, GB, Europe/London");
    expect(first("portland oregon")).toBe("Portland, US, America/Los_Angeles");
  });

  it("lists a country's or a region's cities", () => {
    expect(first("japan")).toBe("Tokyo, JP, Asia/Tokyo");
    expect(first("california")).toBe("Los Angeles, US, America/Los_Angeles");
  });

  it("finds IANA zones by id", () => {
    expect(first("Europe/Berlin")).toBe("zone Europe/Berlin");
    const zones = searchPlaces(index, "america/");
    expect(zones.length).toBeGreaterThan(10);
    expect(zones.every(h => h.kind === "zone")).toBe(true);
    expect(first("etc/utc")).toBe("zone Etc/UTC");
  });

  it("names a zone after its city and its biggest place's country", () => {
    const hit = searchPlaces(index, "America/Argentina/Buenos_Aires")[0];
    expect(hit).toEqual({
      kind: "zone",
      zone: "America/Argentina/Buenos_Aires",
      city: "Buenos Aires",
      country: "Argentina",
    });
    expect(zoneCity("America/Indiana/Knox")).toBe("Knox");
  });

  it("returns nothing for an empty or unmatched query (negative)", () => {
    expect(searchPlaces(index, "")).toEqual([]);
    expect(searchPlaces(index, "  ,, ")).toEqual([]);
    expect(searchPlaces(index, "zzqxv")).toEqual([]);
    expect(searchPlaces(index, "nowhere/at_all")).toEqual([]);
  });

  it("caps the number of results (limit)", () => {
    expect(searchPlaces(index, "san", 5)).toHaveLength(5);
  });

  it("skips malformed rows instead of showing them (edge)", () => {
    const bad: PlacesFile = {
      ...data,
      places: [
        ["Nowhere", "", "ZZ", -1, 0],
        ["Lost", "", "US", -1, 99999],
        ...data.places.slice(0, 3),
      ],
    };
    const small = buildIndex(bad);
    expect(small.places).toHaveLength(3);
  });
});

describe("the places file", () => {
  it("holds only valid zones and safe names", () => {
    for (const z of data.zones)
      expect(
        () => new Intl.DateTimeFormat("en", { timeZone: z })
      ).not.toThrow();
     
    const unsafe = /[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩]/;
    for (const [name, ascii] of data.places) {
      expect(name.length).toBeGreaterThan(0);
      expect(name.length).toBeLessThanOrEqual(80);
      expect(unsafe.test(name) || unsafe.test(ascii)).toBe(false);
    }
    expect(data.source).toMatch(/GeoNames.*CC BY 4\.0/);
  });
});

describe("finding a place however it is written", () => {
  it.each([
    ["東京", "Tokyo"],
    ["Москва", "Moscow"],
    ["القاهرة", "Cairo"],
    ["NYC", "New York City"],
    ["la", "Los Angeles"],
    ["calcutta", "Kolkata"],
    ["bombay", "Mumbai"],
    ["wien", "Vienna"],
    ["cologne", "Köln"],
  ])("%s finds %s (non-latin, edge)", (q, name) => {
    expect(first(q)?.startsWith(`${name},`)).toBe(true);
  });

  it.each([
    ["londn", "London"],
    ["tokio", "Tokyo"],
    ["manchestr", "Manchester"],
  ])("%s, a typo, still finds %s (edge)", (q, name) => {
    expect(first(q)?.startsWith(`${name},`)).toBe(true);
  });

  it("puts big cities before a tiny exact match for a short query (edge)", () => {
    const top = searchPlaces(index, "san", 5).map(h => (h.kind === "place" ? h.place.name : h.city));
    expect(top).not.toContain("San");
    expect(top[0]).toMatch(/^San/);
  });

  it("keeps an exact match first once the query is a real name", () => {
    expect(first("lima")?.startsWith("Lima,")).toBe(true);
  });
});

describe("UTC and offsets", () => {
  // Mid-January: no daylight saving north of the equator.
  const now = new Date("2026-01-15T12:00:00Z");
  const hits = (q: string) => searchPlaces(index, q, 5, now);

  it("UTC is a zone of its own", () => {
    expect(hits("UTC")[0]).toMatchObject({ kind: "zone", zone: "Etc/UTC", city: "UTC" });
    expect(hits("gmt")[0]).toMatchObject({ zone: "Etc/UTC" });
  });

  it("GMT+5 offers the fixed offset, then places on it", () => {
    const [fixed, ...places] = hits("GMT+5");
    // Etc/GMT signs are inverted.
    expect(fixed).toMatchObject({ kind: "zone", zone: "Etc/GMT-5", city: "UTC+5" });
    expect(places.length).toBeGreaterThan(0);
    for (const p of places) expect(p.kind === "place" && p.place.zone).toBeTruthy();
  });

  it("a half-hour offset lists places, as no fixed zone exists (edge)", () => {
    const [top] = hits("UTC+5:30");
    expect(top?.kind).toBe("place");
    expect(top?.kind === "place" && top.place.countryCode).toBe("IN");
  });

  it.each(["UTC+15", "GMT+5:20", "+99"])("refuses %s, which is no real offset (invalid)", q => {
    expect(hits(q).some(h => h.kind === "zone" && h.zone.startsWith("Etc/"))).toBe(false);
  });
});
