# 05 — Device timezone detection

## Purpose

When a workspace has no reference timezone, the app starts from the device's
own zone (`Intl.DateTimeFormat().resolvedOptions().timeZone`). It is instant,
private and works offline. There is no IP lookup: the app never sends the
user's address to a third party, and there is no detection endpoint.

## Behaviour

`detectDeviceZone()` (`src/infrastructure/device/detect-zone.ts`):

- City: the zone's own city, using the current IANA name
  ("Asia/Calcutta" is shown as Kolkata).
- Country: the country of the zone's most populous place
  (`src/data/zone-country.ts`, generated from GeoNames); the zone's
  region ("Asia") when unknown.
- Zone: the name the browser reported, because that is the name it formats with.

## Invariants

- I1. Detection makes no network request.
- I2. A browser that reports UTC, GMT or nothing (privacy modes do) gets UTC.
- I3. An invalid zone string is never used; it counts as UTC.
- I4. The detected zone becomes the reference only when the workspace has
  none: it never overrides a reference the user chose.
- I5. Detection is non-blocking: the page renders first.

## Acceptance scenarios

```gherkin
Scenario: Browser knows its zone
  Given Intl reports "Asia/Dhaka"
  Then the result is { city: "Dhaka", country: "Bangladesh", timezone: "Asia/Dhaka" }
  And no request is made

Scenario: Legacy zone name from the browser (edge)
  Given Intl reports "Asia/Calcutta"
  Then the city is "Kolkata", the country "India" and the zone "Asia/Calcutta"

Scenario: First load with no reference
  Given a workspace with no reference timezone
  When detection completes
  Then the reference is set to the detected zone

Scenario: Detection does not override the user's reference (negative)
  Given a workspace with reference "Europe/Berlin"
  When detection reports "America/New_York"
  Then the reference is still "Europe/Berlin"

Scenario: Browser reports UTC (fallback)
  Given Intl reports "UTC" or "Etc/UTC"
  Then the result is { city: "UTC", country: "UTC", timezone: "UTC" }

Scenario: Browser reports nothing (fallback)
  Given Intl throws or returns undefined
  Then the result is UTC

Scenario: Invalid zone string is rejected (invalid)
  Given Intl reports "Mars/Olympus"
  Then the result is UTC

Scenario: No endpoint exists (negative)
  When a client requests /api/ip-timezone
  Then the server answers 404
```
