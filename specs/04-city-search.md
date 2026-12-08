# 04 — City and abbreviation search

## Purpose

Users add timezones by searching places (city, country, region or IANA zone)
or by picking a common abbreviation (PST, CET, IST). Search runs on the device
over a bundled GeoNames list, so it works offline and nothing the user types
leaves the browser.

## Data

`public/data/places.<hash>.json`, built by `scripts/build-places.mjs` from
GeoNames (CC BY 4.0): places of 100,000 people or more, plus capitals and
first-level seats. Loaded when the Add dialog opens (or on hover or focus of
the Add button) and validated with Zod before use.

## Invariants

- I1. No search makes a network request; the list downloads once per page
  and is cached immutably by its content hash.
- I2. Matching ignores case, accents and punctuation ("sao paulo" finds São Paulo).
- I3. Results rank exact name, then name prefix, then word prefix, then
  substring; ties go to the more populous place. At most 40 results.
- I4. A query containing "/" searches IANA zone ids only.
- I5. An entry already in the workspace shows "Added" and cannot be added again
  (case-insensitive city + country + kind, as the store checks).
- I6. A zone the browser does not know by its current name is added under a
  legacy name it does know (Europe/Kyiv -> Europe/Kiev); if neither works the
  add is refused with an explanation.
- I7. The list is validated: names are 1 to 80 characters with no control or
  bidirectional-override characters, and every zone is valid.

## Acceptance scenarios

### Happy path

```gherkin
Scenario: Search a city and add it
  Given the Add dialog is open on the Cities tab
  When the user types "Tokyo"
  Then "Tokyo, Japan" is the first result, with its GMT offset
  When the user selects it
  Then Tokyo is added and the dialog closes

Scenario: Pick a popular city without searching
  Given the input is empty
  Then the popular cities are listed
  When the user selects "London"
  Then London is added

Scenario: Narrow a city by country or region
  When the user types "portland oregon"
  Then the first result is Portland, Oregon, United States

Scenario: List a country's cities
  When the user types "japan"
  Then Tokyo is the first result

Scenario: Find a zone by its IANA id
  When the user types "Europe/Berlin"
  Then the zone Europe/Berlin is offered as "Berlin, Germany"

Scenario: Add an abbreviation
  Given the Abbreviations tab
  When the user selects "PST"
  Then a card of kind "abbreviation" named PST is added
```

### Edge cases

```gherkin
Scenario: Accents and punctuation are ignored (edge)
  When the user types "lodz"
  Then "Łódź, Poland" is offered

Scenario: Local scripts, old names and short forms (non-latin)
  When the user types "東京", "Москва", "Calcutta", "Wien" or "NYC"
  Then Tokyo, Moscow, Kolkata, Vienna or New York City comes first

Scenario: A typo still finds the city (edge)
  When the user types "londn" or "tokio"
  Then London or Tokyo is offered

Scenario: UTC and offsets
  When the user types "UTC"
  Then UTC (Etc/UTC) is offered
  When the user types "GMT+5"
  Then the fixed offset UTC+5 (Etc/GMT-5) comes first, then places on UTC+5 now
  When the user types "UTC+5:30"
  Then places on that offset are offered, as no fixed zone exists for it

Scenario: A short query prefers big cities to a tiny exact match (edge)
  When the user types "san"
  Then Santiago, San Antonio and the like come before San, Mali

Scenario: A full workspace says so (limit)
  Given the workspace holds 50 timezones
  When the user opens Add
  Then the dialog says the workspace is full and results cannot be chosen

Scenario: An abbreviation typed in the Cities tab points to the right tab (edge)
  When the user types "IST" on the Cities tab
  Then a button offers to show abbreviations

Scenario: No match shows guidance, not an error (negative)
  When the user types "zzqxv"
  Then the empty state suggests a larger city, the country or a zone id

Scenario: The list fails to load (negative)
  Given the place list request fails
  When the user types a query
  Then "The place list didn't load" is shown with Try again
  And Try again downloads it again

Scenario: A malformed or tampered list is rejected (negative)
  Given the served list fails schema validation
  Then no place from it is shown and the load counts as failed

Scenario: Duplicate entries cannot be added (duplicate)
  Given "Tokyo, Japan" is in the workspace
  Then the Tokyo result shows "Added" and is not a button

Scenario: The browser does not know the zone (fallback)
  Given an older browser that only knows "Europe/Kiev"
  When the user adds Kyiv
  Then it is saved with zone "Europe/Kiev"
```
