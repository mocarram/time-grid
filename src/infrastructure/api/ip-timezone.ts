import { LIMITS } from "@config/index";
import { cityForZone, countryForZone } from "@data/timezone-country";
import { isValidIanaZone } from "@domain/timezone/iana";
import {
  type IpTimezoneResponse,
  IpTimezoneResponseSchema,
} from "@schemas/api";

import { apiFetch, type ApiResult } from "./fetch";

export interface IpTimezoneClient {
  detect(signal?: AbortSignal): Promise<ApiResult<IpTimezoneResponse>>;
}

export interface IpTimezoneClientOptions {
  /** The device's zone. Injectable for tests; defaults to Intl. */
  browserZone?: () => string | undefined;
}

const intlZone = (): string | undefined => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
};

/**
 * Browser first (spec 05, I5): the device's zone is instant, private and
 * offline. The endpoint is only asked when the browser reports UTC or an
 * invalid zone, and it receives the browser zone as its own fallback.
 */
export function createIpTimezoneClient(
  opts: IpTimezoneClientOptions = {}
): IpTimezoneClient {
  const browserZone = opts.browserZone ?? intlZone;
  return {
    async detect(signal) {
      const zone = browserZone();
      if (zone && zone !== "UTC" && isValidIanaZone(zone)) {
        return {
          ok: true,
          value: {
            city: cityForZone(zone),
            country: countryForZone(zone),
            timezone: zone,
            source: "browser",
          },
        };
      }
      return apiFetch("/api/ip-timezone", IpTimezoneResponseSchema, {
        signal,
        timeoutMs: LIMITS.ipDetectionTimeoutMs,
        headers: zone ? { "x-timezone": zone } : undefined,
      });
    },
  };
}
