# 13 — Meeting planner

## Purpose

Answer the question the app exists for: when can we all meet? The planner
lays every card's day against the reference zone's day, shows the hours
everyone is working, ranks the best times, and warns when a weekly meeting
will move for someone because clocks change.

## Model

Each card may carry a person's name, working hours (minutes after midnight,
at least an hour) and working days; without them the planner uses the
default hours from Settings and Monday to Friday. Night is 22:00 to 07:00
local time.

`src/domain/planner/planner.ts`:

- `planDay(referenceZone, day, people)`: every 15-minute slot of the
  reference zone's calendar day at real instants (23 or 25 hours on
  clock-change days), with each person's hour: work, awake or night.
- `sharedWindows(slots)`: runs where everyone is working.
- `bestSlots(slots, minutes, 3)`: non-overlapping times ranked by nights,
  then people outside working hours, then time of day.
- `weeklyChanges(referenceZone, meeting, people, weeks)`: for the same
  reference wall-clock time each week, whose local time moves and when.
- `src/domain/planner/ics.ts`: an RFC 5545 event in UTC, text escaped, lines
  folded at 75 octets, URL only http(s).

## Invariants

- I1. All times come from instants and the browser's zone rules: no stored
  offsets.
- I2. Names and hours are validated (40 characters, no control or
  bidirectional-override characters; hours span at least an hour; days 0-6).
- I3. A meeting link carries the instant; whoever opens it sees it first in
  their own zone.
- I4. Calendar files and links are made on the device.

## Acceptance scenarios

```gherkin
Scenario: Shared hours for a four-city team across clock changes (dst)
  Given New York, São Paulo, London and Berlin working 09:00 to 17:00 every day
  Then the shared window is 14:00-16:00 UTC in January
  And 13:00-16:00 UTC on 8 March 2026 (US changes)
  And 13:00-15:00 UTC on 29 March 2026 (EU changes, a 23-hour London day)
  And 13:00-16:00 UTC on 25 October 2026 (EU changes back, 25 hours)
  And 14:00-16:00 UTC on 1 November 2026 (US changes back)

Scenario: Pick a time
  Given the planner for Monday 9 March 2026, London with New York and Berlin
  Then it says "Everyone is working 1:00 PM – 4:00 PM London time."
  When the user chooses Use this time on the first suggestion
  Then the reference card shows 1:00 PM

Scenario: Weekly meeting warning (dst)
  Then it warns that from Mon 30 Mar the meeting moves from 9:00 AM to 8:00 AM for New York City

Scenario: No shared hours (edge)
  Given Dhaka and Los Angeles
  Then it says no time suits everyone and the best time keeps both out of their night

Scenario: Calendar file
  When the user adds a suggestion to their calendar
  Then an .ics file downloads with DTSTART and DTEND in UTC

Scenario: Meeting link opened elsewhere
  When a link for 13:00 UTC on 9 March 2026 is opened in Tokyo
  Then a banner says the time is 10:00 PM on Monday 9th March where they are

Scenario: Name with hidden characters (tamper)
  When a card's name contains a right-to-left override
  Then it is refused with a message

Scenario: Calendar text cannot inject properties (tamper)
  Given a title with a line break followed by "ATTENDEE:"
  Then the line break is escaped and no new property appears

Scenario: A javascript: link is left out of the calendar file (invalid)
  Then the file has no URL line
```
