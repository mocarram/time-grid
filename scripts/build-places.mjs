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

// More names to find a place by (an alternate name is shown nowhere, only
// matched): old and local names people still type, and common short forms.
// Keyed "GeoNames name|country"; the build fails if a key stops matching.
const ALIASES = {
  "New York City|US": ["NYC"], "Los Angeles|US": ["LA"], "San Francisco|US": ["SF"],
  "Washington|US": ["DC", "Washington DC"], "Las Vegas|US": ["Vegas"], "Philadelphia|US": ["Philly"],
  "Mexico City|MX": ["CDMX", "Ciudad de México"], "Hong Kong|HK": ["HK"], "Kuala Lumpur|MY": ["KL"],
  "Mumbai|IN": ["Bombay"], "Kolkata|IN": ["Calcutta"], "Chennai|IN": ["Madras"], "Bengaluru|IN": ["Bangalore"],
  "Pune|IN": ["Poona"], "Kochi|IN": ["Cochin"], "Varanasi|IN": ["Benares"],
  "Dhaka|BD": ["Dacca"], "Chattogram|BD": ["Chittagong"], "Yangon|MM": ["Rangoon"],
  "Beijing|CN": ["Peking"], "Guangzhou|CN": ["Canton"], "Ho Chi Minh City|VN": ["Saigon", "HCMC"],
  "Kyiv|UA": ["Kiev"], "Saint Petersburg|RU": ["St Petersburg", "Leningrad"], "Moscow|RU": ["Moskva"],
  "Istanbul|TR": ["Constantinople"], "Almaty|KZ": ["Alma-Ata"], "Astana|KZ": ["Nur-Sultan"],
  "Vienna|AT": ["Wien"], "Prague|CZ": ["Praha"], "Warsaw|PL": ["Warszawa"], "Munich|DE": ["München"],
  "Nuremberg|DE": ["Nürnberg"], "Köln|DE": ["Cologne"], "Rome|IT": ["Roma"], "Milan|IT": ["Milano"],
  "Naples|IT": ["Napoli"], "Florence|IT": ["Firenze"], "Venice|IT": ["Venezia"], "Turin|IT": ["Torino"],
  "Lisbon|PT": ["Lisboa"], "Brussels|BE": ["Bruxelles", "Brussel"], "Antwerp|BE": ["Antwerpen"],
  "Copenhagen|DK": ["København"], "Gothenburg|SE": ["Göteborg"], "The Hague|NL": ["Den Haag"],
  "Geneva|CH": ["Genève"], "Bucharest|RO": ["București"], "Belgrade|RS": ["Beograd"], "Athens|GR": ["Athina"],
};
const aliasUsed = new Set();

// The scripts a country writes its place names in: an alternate name in one of
// them is the local name (東京, Москва, القاهرة), so people can search the way
// they write. Latin-script countries need none: folding already matches them.
const INDIC = "Devanagari|Bengali|Gurmukhi|Gujarati|Oriya|Tamil|Telugu|Kannada|Malayalam";
const SCRIPTS = {
  Han: "CN TW HK MO", "Han|Hiragana|Katakana": "JP", Hangul: "KR KP",
  Cyrillic: "RU UA BY BG RS MK KZ KG TJ MN", Greek: "GR CY", Hebrew: "IL",
  Arabic: "SA AE EG IQ SY JO LB KW QA BH OM YE LY TN DZ MA SD PS MR IR AF PK",
  [INDIC]: "IN", Devanagari: "NP", Bengali: "BD", Thai: "TH", Georgian: "GE", Armenian: "AM",
  Ethiopic: "ET ER", "Sinhala|Tamil": "LK", Myanmar: "MM", Khmer: "KH", Lao: "LA",
};
const localScript = new Map();
for (const [scripts, codes] of Object.entries(SCRIPTS)) {
  const letters = scripts.split("|").map((s) => `\\p{Script=${s}}`).join("");
  const re = new RegExp(`^[${letters}][${letters}\\s\\-'·・ー]*$`, "u");
  for (const cc of codes.split(" ")) localScript.set(cc, re);
}
const MAX_LOCAL = 3;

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
  const [, rawName, ascii, alternates, , , featureClass, featureCode, cc, , a1, , , , pop, , , tz] = r;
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
  // Alternate names: an ASCII spelling, local-script names, curated aliases.
  const alts = [];
  const seen = new Set([fold(name)]);
  const addAlt = (s) => {
    const clean = cleanName(s);
    if (!clean || clean.includes("|") || clean.length > 40) return;
    const f = fold(clean);
    if (f && !seen.has(f)) { seen.add(f); alts.push(clean); }
  };
  addAlt(ascii);
  const script = localScript.get(cc);
  if (script) {
    let n = 0;
    for (const a of (alternates ?? "").split(",")) {
      if (n >= MAX_LOCAL) break;
      if (script.test(a.trim())) { const before = alts.length; addAlt(a); n += alts.length - before; }
    }
  }
  for (const a of ALIASES[`${name}|${cc}`] ?? []) { addAlt(a); aliasUsed.add(`${name}|${cc}`); }
  kept.set(key, { name, alts: alts.join("|"), cc, region, tz, population });
}
const unused = Object.keys(ALIASES).filter((k) => !aliasUsed.has(k));
if (unused.length) {
  console.error("aliases for places not in the list:", unused.join(", "));
  process.exit(1);
}

// Most populous first: list order is the search's tie-break.
const places = [...kept.values()].sort((a, b) => b.population - a.population || a.name.localeCompare(b.name));
const zones = [...new Set(places.map((p) => p.tz))].sort();
const regions = [...new Set(places.map((p) => p.region).filter(Boolean))].sort();
const usedCountries = [...new Set(places.map((p) => p.cc))].sort();
const zi = new Map(zones.map((z, i) => [z, i]));
const ri = new Map(regions.map((r, i) => [r, i]));

const data = {
  v: 2,
  source: "GeoNames (geonames.org), CC BY 4.0",
  countries: Object.fromEntries(usedCountries.map((c) => [c, countries.get(c)])),
  zones,
  regions,
  // [name, other names joined by "|" or "", country code, region index or -1, zone index]
  places: places.map((p) => [p.name, p.alts, p.cc, p.region ? ri.get(p.region) : -1, zi.get(p.tz)]),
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
