// Loads the bundled place list once per page. Same-origin and content-hashed,
// but still checked: a corrupt or stale cached copy must not reach the UI.

import { PLACES_URL } from "@data/places-file";
import {
  buildIndex,
  type PlaceIndex,
  type PlacesFile,
} from "@domain/places/search";
import { isSafeText } from "@schemas/text";
import { z } from "@schemas/zod";

const Name = z.string().max(80).refine(isSafeText);
/** Other names joined by "|": a few, each at most 40 characters. */
const OtherNames = z.string().max(400).refine(isSafeText);
const PlacesFileSchema = z.object({
  v: z.literal(2),
  source: z.string().max(200),
  countries: z.record(z.string().regex(/^[A-Z]{2}$/), Name),
  zones: z.array(z.string().max(80)).max(1000),
  regions: z.array(Name).max(20_000),
  places: z
    .array(
      z.tuple([
        Name.min(1),
        OtherNames,
        z.string().length(2),
        z.number().int(),
        z.number().int(),
      ])
    )
    .max(50_000),
});

let pending: Promise<PlaceIndex> | null = null;

const runtimeZones = (): string[] => {
  try {
    return typeof Intl.supportedValuesOf === "function"
      ? Intl.supportedValuesOf("timeZone")
      : [];
  } catch {
    return [];
  }
};

/** The search index; the first call downloads it, later calls share it. A failure can be retried. */
export function loadPlaces(fetcher: typeof fetch = fetch): Promise<PlaceIndex> {
  pending ??= fetcher(PLACES_URL, { credentials: "omit" })
    .then(res => {
      if (!res.ok) throw new Error(`places: HTTP ${res.status}`);
      return res.json() as Promise<unknown>;
    })
    .then(json =>
      buildIndex(PlacesFileSchema.parse(json) as PlacesFile, runtimeZones())
    )
    .catch((error: unknown) => {
      pending = null;
      throw error;
    });
  return pending;
}

/** Start the download early (hover or focus on Add). Errors surface on the real call. */
export function preloadPlaces(): void {
  loadPlaces().catch(() => {});
}

/** Tests only. */
export function resetPlacesCache(): void {
  pending = null;
}
