#!/usr/bin/env node
// Builds the offline place list (public/data/places.<hash>.json) from GeoNames.
//
//   node scripts/build-places.mjs <dir>
//
// <dir> holds three files from https://download.geonames.org/export/dump/:
// cities15000.txt (unzipped), countryInfo.txt and admin1CodesASCII.txt. They
// are input, not code: every row is validated and anything odd is dropped, so
// the output is plain data. GeoNames data is CC BY 4.0; the app credits it.

import { createHash } from "node:crypto";
import { readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2];
if (!dir) {
  console.error("usage: node scripts/build-places.mjs <geonames-dir>");
  process.exit(1);
}

/** Places smaller than this are left out, unless they are a capital or a state
 * seat. 100k keeps the file near 100 KB gzipped; any zone is still found by
 * its name or country. */
const MIN_POPULATION = 100_000;
const KEEP_CODES = new Set(["PPLC", "PPLA"]);
const MAX_NAME = 80;

// Control characters and bidirectional overrides could spoof what the UI shows.
const UNSAFE = /[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩﻿]/;
const cleanName = (s) => {
  const t = (s ?? "").trim().normalize("NFC");
  return t.length > 0 && t.length <= MAX_NAME && !UNSAFE.test(t) ? t : null;
};

// Same folding as src/domain/places/search.ts: an ASCII spelling is kept only
// when folding the name does not already produce it (Łódź -> lodz, but
// Москва needs Moscow).
const fold = (s) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[łŀ]/g, "l").replace(/ø/g, "o").replace(/đ|ð/g, "d").replace(/ß/g, "ss").replace(/æ/g, "ae").replace(/œ/g, "oe").replace(/ı/g, "i").replace(/þ/g, "th")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();

const zoneOk = new Map();
const validZone = (z) => {
  if (!zoneOk.has(z)) {
    let ok = /^[A-Za-z][A-Za-z0-9_+\-/]{1,40}$/.test(z);
    if (ok) {
      try {
        new Intl.DateTimeFormat("en", { timeZone: z });
      } catch {
        ok = false;
      }
    }
    zoneOk.set(z, ok);
  }
  return zoneOk.get(z);
};

const rows = (file) =>
  readFileSync(join(dir, file), "utf8")
    .split("\n")
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => l.split("\t"));

// Countries: ISO code -> English name.
const countries = new Map();
for (const r of rows("countryInfo.txt")) {
  const name = cleanName(r[4]);
  if (/^[A-Z]{2}$/.test(r[0]) && name) countries.set(r[0], name);
}

// First-level divisions: "CC.code" -> name.
const admin1 = new Map();
for (const r of rows("admin1CodesASCII.txt")) {
  const name = cleanName(r[1]);
  if (/^[A-Z]{2}\.[A-Za-z0-9]{1,20}$/.test(r[0]) && name) admin1.set(r[0], name);
}

// Cities (GeoNames "geoname" table, 19 columns).
const dropped = { columns: 0, name: 0, country: 0, zone: 0, small: 0, duplicate: 0 };
const kept = new Map();
for (const r of rows("cities15000.txt")) {
  if (r.length !== 19) { dropped.columns++; continue; }
  const [, rawName, ascii, , , , featureClass, featureCode, cc, , a1, , , , pop, , , tz] = r;
  const name = cleanName(rawName);
  if (!name || featureClass !== "P") { dropped.name++; continue; }
  if (!countries.has(cc)) { dropped.country++; continue; }
  if (!validZone(tz)) { dropped.zone++; continue; }
  const population = Number.parseInt(pop, 10) || 0;
  if (population < MIN_POPULATION && !KEEP_CODES.has(featureCode)) { dropped.small++; continue; }
  const region = admin1.get(`${cc}.${a1}`) ?? "";
  const key = `${name}|${cc}|${region}`;
  const prev = kept.get(key);
  if (prev && prev.population >= population) { dropped.duplicate++; continue; }
  if (prev) dropped.duplicate++;
  const asciiName = cleanName(ascii);
  kept.set(key, { name, ascii: asciiName && fold(asciiName) !== fold(name) ? asciiName : "", cc, region, tz, population });
}

// Most populous first: list order is the search's tie-break.
const places = [...kept.values()].sort((a, b) => b.population - a.population || a.name.localeCompare(b.name));
const zones = [...new Set(places.map((p) => p.tz))].sort();
const regions = [...new Set(places.map((p) => p.region).filter(Boolean))].sort();
const usedCountries = [...new Set(places.map((p) => p.cc))].sort();
const zi = new Map(zones.map((z, i) => [z, i]));
const ri = new Map(regions.map((r, i) => [r, i]));

const data = {
  v: 1,
  source: "GeoNames (geonames.org), CC BY 4.0",
  countries: Object.fromEntries(usedCountries.map((c) => [c, countries.get(c)])),
  zones,
  regions,
  // [name, ascii name or "", country code, region index or -1, zone index]
  places: places.map((p) => [p.name, p.ascii, p.cc, p.region ? ri.get(p.region) : -1, zi.get(p.tz)]),
};

const json = JSON.stringify(data);
const hash = createHash("sha256").update(json).digest("hex").slice(0, 10);
const outDir = "public/data";
for (const f of readdirSync(outDir)) if (/^places\.[0-9a-f]+\.json$/.test(f)) unlinkSync(join(outDir, f));
const file = `places.${hash}.json`;
writeFileSync(join(outDir, file), json);
writeFileSync(
  "src/data/places-file.ts",
  `// Generated by scripts/build-places.mjs. Do not edit.\n` +
    `export const PLACES_URL = "/data/${file}";\n` +
    `export const PLACES_COUNT = ${places.length};\n`,
);
// Zone -> country of its most populous place, for naming the device's zone
// without loading the whole list.
const zoneCountry = {};
for (const p of places) zoneCountry[p.tz] ??= countries.get(p.cc);
writeFileSync(
  "src/data/zone-country.ts",
  `// Generated by scripts/build-places.mjs from GeoNames (CC BY 4.0). Do not edit.\n` +
    `// The country of each zone's most populous place.\n` +
    `export const ZONE_COUNTRY: Readonly<Record<string, string>> = ${JSON.stringify(zoneCountry, null, 2)};\n`,
);
console.log(`${places.length} places, ${zones.length} zones, ${usedCountries.length} countries -> ${outDir}/${file} (${(json.length / 1024).toFixed(0)} KB)`);
console.log("dropped:", dropped);
