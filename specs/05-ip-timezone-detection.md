# 05 — IP timezone detection

## Purpose

When a workspace has no reference timezone, the app suggests one. The
browser's own zone (`Intl.DateTimeFormat`) comes first: it is instant,
private, works offline and follows the device setting. The IP lookup is only
asked when the browser reports UTC, which usually means the zone is unknown.

## Endpoint

`GET /api/ip-timezone` — returns `{ city, country, timezone, source }` where
`source ∈ "ip" | "browser"`.

## Provider chain

Client (`createIpTimezoneClient().detect()`):

1. browser `Intl.DateTimeFormat().resolvedOptions().timeZone`, when it is a
   valid IANA zone other than `UTC`. City and country come from
   `src/data/timezone-country.ts`; no request is made.
2. otherwise `GET /api/ip-timezone`, sending the browser zone in the
   `x-timezone` header.

Server (`/api/ip-timezone`):

1. ipapi.co (HTTPS)
2. ip-api.com (HTTP)
3. the `x-timezone` header (the browser zone)
4. UTC (last resort)

## Invariants

- I1. If the client IP is loopback (`127.0.0.1`, `::1`) or empty, providers
  are skipped and the browser fallback is used.
- I2. Detection result is cached client-side for the session (no repeat
  requests on re-render).
- I3. Detection is **non-blocking**: the UI renders without it.
- I5. When the browser knows its zone, detection makes **no network request**.
- I4. The detected timezone is set as the workspace reference **only when the
  workspace has none** — never overrides a user-set reference.

## Acceptance scenarios

```gherkin
Scenario: Browser knows its zone → no request
  Given Intl resolvedOptions().timeZone is "Asia/Dhaka"
  When the client detects
  Then no request is made to /api/ip-timezone
  And the result is { city: "Dhaka", country: "Bangladesh", timezone: "Asia/Dhaka", source: "browser" }

Scenario: Browser reports UTC → falls back to the endpoint with the header
  Given Intl resolvedOptions().timeZone is "UTC"
  When the client detects
  Then /api/ip-timezone is requested with x-timezone: UTC

Scenario: Browser zone is invalid → falls back to the endpoint
  Given Intl resolvedOptions().timeZone is "Mars/Olympus"
  Then /api/ip-timezone is requested

Scenario: ipapi.co succeeds
  Given a non-loopback IP and ipapi.co returns city/timezone
  Then source is "ip" and timezone matches the response

Scenario: ipapi.co returns error: true → falls back to ip-api.com
  Given ipapi.co returns { error: true }
  Then ip-api.com is queried
  And on success, source is "ip"

Scenario: Both providers fail → browser fallback
  Then source is "browser" and timezone equals Intl resolvedOptions().timeZone

Scenario: Browser timezone is "UTC" → return UTC
  Then the response is { city: "UTC", country: "UTC", timezone: "UTC", source: "browser" }

Scenario: Loopback IP skips upstream
  Given x-forwarded-for is "127.0.0.1"
  Then no upstream request is made

Scenario: Auto-suggest does not override user reference
  Given a workspace with reference "Europe/Berlin"
  When IP detection returns "America/New_York"
  Then the workspace reference is still "Europe/Berlin"

Scenario: First-load suggestion when workspace has no reference
  Given a workspace with referenceTimezone: undefined
  When IP detection completes successfully
  Then the workspace reference is set to the detected zone

Scenario: SSRF-safe — endpoint never proxies arbitrary URLs
  Given a request to /api/ip-timezone?url=http://internal
  Then the URL parameter is ignored
```
