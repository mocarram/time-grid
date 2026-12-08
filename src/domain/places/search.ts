// Offline place search over the bundled GeoNames list (public/data/places.*.json,
// built by scripts/build-places.mjs). Pure: no I/O, no host-zone dependence.

import { offsetMinutesAt } from "@domain/timezone/offset";

/** The file as stored: compact tuples, most populous place first. */
export interface PlacesFile {
  v: 2;
  source: string;
  countries: Record<string, string>;
  zones: string[];
  regions: string[];
  /**
   * [name, other names joined by "|" or "", country code, region index or -1,
   * zone index]. Other names: ASCII spelling, local-script names, old names
   * and short forms (Calcutta, 東京, NYC). They are matched, never shown.
   */
  places: [string, string, string, number, number][];
}

export interface Place {
  name: string;
  country: string;
  countryCode: string;
  /** State, province or other first-level division; "" when unknown. */
  region: string;
  zone: string;
}

interface Keys {
  name: string;
  alts: string[];
  country: string;
  region: string;
}

export interface PlaceIndex {
  places: Place[];
  keys: Keys[];
  /** Zones to offer by name: the file's, plus any the runtime knows. */
  zones: { zone: string; key: string; city: string; country: string }[];
}

export type SearchHit =
  | { kind: "place"; place: Place }
  | { kind: "zone"; zone: string; city: string; country: string };

/** Lower-case, strip accents and punctuation: "São Paulo" and "sao-paulo" match. */
 
const ASCII = /^[\u0000-\u007f]*$/;

export function fold(s: string): string {
  // Most names are plain ASCII: skip Unicode normalisation for them.
  if (ASCII.test(s))
    return s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  return s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[łŀ]/g, "l")
    .replace(/ø/g, "o")
    .replace(/đ|ð/g, "d")
    .replace(/ß/g, "ss")
    .replace(/æ/g, "ae")
    .replace(/œ/g, "oe")
    .replace(/ı/g, "i")
    .replace(/þ/g, "th")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** "America/Argentina/Buenos_Aires" -> "Buenos Aires". */
export function zoneCity(zone: string): string {
  const last = zone.split("/").pop() ?? zone;
  return last.replace(/_/g, " ");
}

/** Common short names for countries, folded. */
const COUNTRY_ALIASES: Record<string, string> = {
  uk: "GB",
  england: "GB",
  scotland: "GB",
  wales: "GB",
  britain: "GB",
  us: "US",
  usa: "US",
  america: "US",
  uae: "AE",
  emirates: "AE",
  korea: "KR",
  russia: "RU",
  holland: "NL",
};

export function buildIndex(
  file: PlacesFile,
  extraZones: readonly string[] = []
): PlaceIndex {
  const places: Place[] = [];
  const keys: Keys[] = [];
  const zoneCountry = new Map<string, string>();
  // Countries and regions repeat across thousands of rows: fold each once.
  const folded = new Map<string, string>();
  const foldOnce = (s: string) => {
    let f = folded.get(s);
    if (f === undefined) folded.set(s, (f = fold(s)));
    return f;
  };
  for (const [name, others, cc, regionIndex, zoneIndex] of file.places) {
    const zone = file.zones[zoneIndex];
    const country = file.countries[cc];
    if (!zone || !country) continue; // a malformed row is skipped, never shown
    const region = regionIndex >= 0 ? (file.regions[regionIndex] ?? "") : "";
    places.push({ name, country, countryCode: cc, region, zone });
    keys.push({
      name: fold(name),
      alts: others ? others.split("|").map(fold).filter(Boolean) : [],
      country: foldOnce(country),
      region: foldOnce(region),
    });
    // Most populous place first, so the first seen is the zone's country.
    if (!zoneCountry.has(zone)) zoneCountry.set(zone, country);
  }
  const zones = [...new Set([...file.zones, ...extraZones])].map(zone => ({
    zone,
    key: fold(zone),
    city: zoneCity(zone),
    country: zoneCountry.get(zone) ?? zone.split("/")[0] ?? zone,
  }));
  return { places, keys, zones };
}

/** 0 exact, 1 prefix, 2 word prefix, 3 inside a word; null when no match. */
function nameScore(key: string, q: string): number | null {
  if (!key) return null;
  if (key === q) return 0;
  if (key.startsWith(q)) return 1;
  if (` ${key}`.includes(` ${q}`)) return 2;
  if (q.length >= 4 && key.includes(q)) return 3;
  return null;
}

function bestName(k: Keys, q: string): number | null {
  // A short exact name ("San", a town in Mali) ranks with prefixes, so bigger
  // places that start with it come first; a chosen short form ("NYC") does not.
  const own = nameScore(k.name, q);
  let best = own === 0 && q.length < 4 ? 1 : own;
  for (const alt of k.alts) {
    const s = nameScore(alt, q);
    if (s !== null && (best === null || s < best)) best = s;
  }
  return best;
}

/** Edits (insert, delete, change, swap) between two short strings, or more than `max`. */
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j]! + 1, row[j - 1]! + 1, prev[j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        v = Math.min(v, prev2[j - 2]! + 1);
      row.push(v);
      rowMin = Math.min(rowMin, v);
    }
    if (rowMin > max) return max + 1;
    prev2 = prev;
    prev = row;
  }
  return prev[b.length]!;
}

/** "londn" -> London: the closest names within one or two typos. */
function typoScore(k: Keys, q: string): number | null {
  const max = q.length <= 5 ? 1 : 2;
  let best = max + 1;
  for (const key of [k.name, ...k.alts]) {
    if (!key || key.charCodeAt(0) > 0x7f) continue; // other scripts: no typos to fix
    // The whole name, or as much of it as was typed ("manchestr" -> Manchester).
    best = Math.min(best, distance(q, key, max), distance(q, key.slice(0, q.length), max));
    if (best === 1) break;
  }
  return best <= max ? 10 + best : null;
}

const OFFSET = /^\s*(?:utc|gmt)?\s*([+\-\u2212])\s*(\d{1,2})(?::?(\d{2}))?\s*$/i;
const UTC_ONLY = /^\s*(?:utc|gmt|z|zulu|coordinated universal time)\s*$/i;

/** "UTC", "GMT+5", "+5:30", "utc -3": minutes east of UTC, or null. */
export function parseOffset(query: string): number | null {
  if (UTC_ONLY.test(query)) return 0;
  const m = OFFSET.exec(query);
  if (!m) return null;
  const hours = Number(m[2]);
  const minutes = m[3] ? Number(m[3]) : 0;
  if (minutes % 15 !== 0 || minutes >= 60) return null;
  const total = (m[1] === "+" ? 1 : -1) * (hours * 60 + minutes);
  return total >= -12 * 60 && total <= 14 * 60 ? total : null;
}

const offsetLabel = (minutes: number) => {
  if (minutes === 0) return "UTC";
  const a = Math.abs(minutes);
  const mm = a % 60 ? `:${String(a % 60).padStart(2, "0")}` : "";
  return `UTC${minutes > 0 ? "+" : "−"}${Math.floor(a / 60)}${mm}`;
};

/**
 * An offset query: the fixed-offset zone (whole hours only: Etc/GMT zones),
 * then the largest places on that offset at `now`.
 */
function offsetHits(index: PlaceIndex, minutes: number, now: Date, limit: number): SearchHit[] {
  const hits: SearchHit[] = [];
  if (minutes % 60 === 0) {
    const h = Math.abs(minutes / 60);
    // Etc/GMT signs are inverted: Etc/GMT-5 is five hours east of UTC.
    const zone = minutes === 0 ? "Etc/UTC" : `Etc/GMT${minutes > 0 ? "-" : "+"}${h}`;
    hits.push({
      kind: "zone",
      zone,
      city: offsetLabel(minutes),
      country: minutes === 0 ? "Coordinated Universal Time" : "Fixed offset",
    });
  }
  const onOffset = new Set(
    index.zones.filter(z => offsetMinutesAt(z.zone, now) === minutes).map(z => z.zone)
  );
  for (const place of index.places) {
    if (hits.length >= limit) break;
    if (onOffset.has(place.zone)) hits.push({ kind: "place", place });
  }
  return hits;
}

/** Does the qualifier ("france", "fr", "oregon", "uk") fit this place? */
function qualifies(k: Keys, place: Place, q: string): boolean {
  if (k.country.startsWith(q) || ` ${k.country}`.includes(` ${q}`)) return true;
  if (k.region && (k.region.startsWith(q) || ` ${k.region}`.includes(` ${q}`)))
    return true;
  if (q.length === 2 && place.countryCode.toLowerCase() === q) return true;
  return COUNTRY_ALIASES[q] === place.countryCode;
}

/**
 * Search by city (any spelling GeoNames gives), optionally narrowed by country
 * or region ("portland oregon", "paris, fr"); by country or region alone
 * ("japan", "california"); or by IANA zone ("Europe/Berlin", "america/").
 * Ties go to the more populous place.
 */
export function searchPlaces(
  index: PlaceIndex,
  query: string,
  limit = 40,
  now: Date = new Date()
): SearchHit[] {
  const offset = parseOffset(query);
  if (offset !== null) return offsetHits(index, offset, now, limit);
  const q = fold(query);
  if (!q) return [];
  const tokens = q.split(" ");
  const scored: { score: number; rank: number; hit: SearchHit }[] = [];

  // Zones, when the query looks like one.
  if (query.includes("/")) {
    for (const z of index.zones) {
      const s = nameScore(z.key, q);
      if (s !== null)
        scored.push({
          score: s,
          rank: 0,
          hit: { kind: "zone", zone: z.zone, city: z.city, country: z.country },
        });
    }
    return scored
      .sort((a, b) => a.score - b.score || a.hit.kind.localeCompare(b.hit.kind))
      .slice(0, limit)
      .map(s => s.hit);
  }

  const aliasCode = COUNTRY_ALIASES[q];
  for (let i = 0; i < index.places.length; i++) {
    const k = index.keys[i]!;
    const place = index.places[i]!;
    let score = bestName(k, q);
    // City then qualifier: try each split point ("new york usa" -> "new york" + "usa").
    for (let cut = tokens.length - 1; score === null && cut >= 1; cut--) {
      const head = tokens.slice(0, cut).join(" ");
      const tail = tokens.slice(cut).join(" ");
      const s = bestName(k, head);
      if (s !== null && s <= 2 && qualifies(k, place, tail)) score = s + 0.5;
    }
    // Country or region on its own.
    if (score === null && q.length >= 3) {
      if (k.country === q || (q.length >= 4 && k.country.startsWith(q)))
        score = 4;
      else if (k.region === q) score = 4.5;
    }
    if (score === null && aliasCode === place.countryCode) score = 4;
    if (score !== null)
      scored.push({ score, rank: i, hit: { kind: "place", place } });
  }
  // Nothing (or next to nothing) matched as typed: try one or two typos.
  if (scored.length < 3 && q.length >= 4 && !q.includes(" ")) {
    for (let i = 0; i < index.places.length; i++) {
      const s = typoScore(index.keys[i]!, q);
      if (s !== null && !scored.some(x => x.rank === i))
        scored.push({ score: s, rank: i, hit: { kind: "place", place: index.places[i]! } });
    }
  }
  scored.sort((a, b) => a.score - b.score || a.rank - b.rank);
  return scored.slice(0, limit).map(s => s.hit);
}
