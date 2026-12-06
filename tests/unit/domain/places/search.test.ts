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
