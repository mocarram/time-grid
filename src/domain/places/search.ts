// Offline place search over the bundled GeoNames list (public/data/places.*.json,
// built by scripts/build-places.mjs). Pure: no I/O, no host-zone dependence.

/** The file as stored: compact tuples, most populous place first. */
export interface PlacesFile {
  v: 1;
  source: string;
  countries: Record<string, string>;
  zones: string[];
  regions: string[];
  /** [name, ascii name or "", country code, region index or -1, zone index] */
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
  alt: string;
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
  for (const [name, ascii, cc, regionIndex, zoneIndex] of file.places) {
    const zone = file.zones[zoneIndex];
    const country = file.countries[cc];
    if (!zone || !country) continue; // a malformed row is skipped, never shown
    const region = regionIndex >= 0 ? (file.regions[regionIndex] ?? "") : "";
    places.push({ name, country, countryCode: cc, region, zone });
    keys.push({
      name: fold(name),
      alt: ascii ? fold(ascii) : "",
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

const bestName = (k: Keys, q: string) => {
  const a = nameScore(k.name, q);
  const b = nameScore(k.alt, q);
  return a === null ? b : b === null ? a : Math.min(a, b);
};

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
  limit = 40
): SearchHit[] {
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
  scored.sort((a, b) => a.score - b.score || a.rank - b.rank);
  return scored.slice(0, limit).map(s => s.hit);
}
