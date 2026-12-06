// The device's own zone, from the browser. No request leaves the device: the
// IP lookups this replaces sent the user's address to third parties.

import { zoneCity } from "@domain/places/search";
import { currentZoneName } from "@domain/timezone/aliases";
import { isValidIanaZone } from "@domain/timezone/iana";

export interface DetectedZone {
  city: string;
  country: string;
  timezone: string;
}

const UTC: DetectedZone = { city: "UTC", country: "UTC", timezone: "UTC" };

const intlZone = (): string | undefined => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
};

/**
 * The device zone with a city and country to show. UTC when the browser does
 * not say (privacy modes report UTC on purpose) or reports something invalid.
 */
export async function detectDeviceZone(
  read: () => string | undefined = intlZone
): Promise<DetectedZone> {
  const raw = read();
  if (
    !raw ||
    !isValidIanaZone(raw) ||
    /^(Etc\/)?(UTC|UCT|GMT|Universal|Zulu)$/.test(raw)
  )
    return UTC;
  const name = currentZoneName(raw);
  // The zone-to-country table is only needed here, so it loads on its own.
  const { ZONE_COUNTRY } = await import("@data/zone-country");
  return {
    city: zoneCity(name),
    country: ZONE_COUNTRY[name] ?? name.split("/")[0] ?? "Local",
    // Keep the name the runtime gave: it is the one it formats with.
    timezone: raw,
  };
}
