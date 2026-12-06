// Legacy and current IANA names for the same zone. Browsers built on ICU often
// report the legacy name (Chrome: "Asia/Calcutta" for India) while GeoNames and
// IANA use the current one ("Asia/Kolkata"). Both always mean the same rules.

import { isValidIanaZone } from "./iana";

/** Legacy name -> current IANA name. */
export const LEGACY_ZONES: Readonly<Record<string, string>> = {
  "Africa/Asmera": "Africa/Asmara",
  "America/Buenos_Aires": "America/Argentina/Buenos_Aires",
  "America/Catamarca": "America/Argentina/Catamarca",
  "America/Cordoba": "America/Argentina/Cordoba",
  "America/Godthab": "America/Nuuk",
  "America/Indianapolis": "America/Indiana/Indianapolis",
  "America/Jujuy": "America/Argentina/Jujuy",
  "America/Louisville": "America/Kentucky/Louisville",
  "America/Mendoza": "America/Argentina/Mendoza",
  "America/Montreal": "America/Toronto",
  "Asia/Calcutta": "Asia/Kolkata",
  "Asia/Dacca": "Asia/Dhaka",
  "Asia/Istanbul": "Europe/Istanbul",
  "Asia/Katmandu": "Asia/Kathmandu",
  "Asia/Rangoon": "Asia/Yangon",
  "Asia/Saigon": "Asia/Ho_Chi_Minh",
  "Asia/Thimbu": "Asia/Thimphu",
  "Asia/Ulan_Bator": "Asia/Ulaanbaatar",
  "Atlantic/Faeroe": "Atlantic/Faroe",
  "Europe/Kiev": "Europe/Kyiv",
  "Europe/Uzhgorod": "Europe/Kyiv",
  "Europe/Zaporozhye": "Europe/Kyiv",
  "Pacific/Enderbury": "Pacific/Kanton",
  "Pacific/Ponape": "Pacific/Pohnpei",
  "Pacific/Truk": "Pacific/Chuuk",
};

const CURRENT_TO_LEGACY = new Map<string, string[]>();
for (const [legacy, current] of Object.entries(LEGACY_ZONES)) {
  CURRENT_TO_LEGACY.set(current, [
    ...(CURRENT_TO_LEGACY.get(current) ?? []),
    legacy,
  ]);
}

/** The current IANA name for display and comparison ("Asia/Calcutta" -> "Asia/Kolkata"). */
export function currentZoneName(zone: string): string {
  return LEGACY_ZONES[zone] ?? zone;
}

/**
 * A name this runtime accepts for the zone: the zone itself, or a legacy name
 * when an older browser does not know the current one (Europe/Kyiv dates from
 * 2022). Null when neither works.
 */
export function runtimeZoneName(zone: string): string | null {
  if (isValidIanaZone(zone)) return zone;
  for (const legacy of CURRENT_TO_LEGACY.get(zone) ?? [])
    if (isValidIanaZone(legacy)) return legacy;
  return null;
}
