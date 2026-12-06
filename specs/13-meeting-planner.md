# 13 — Meeting planner

## Purpose

Answer the question the app exists for: when can we all meet? The planner
lays every card's day against the reference zone's day. The user drags across
the hours to choose a time and sees, row by row, what it means for each
person. The planner also outlines the hours everyone is working, ranks the
best times, and warns when a weekly meeting will move for someone because
clocks change.

## Model

Each card may carry a person's name, working hours (minutes after midnight,
at least an hour) and working days; without them the planner uses the
default hours from Settings and Monday to Friday. Night is 22:00 to 07:00
local time.

`src/domain/planner/planner.ts`:

- `planDay(referenceZone, day, people)`: every 15-minute slot of the
  reference zone's calendar day at real instants (23 or 25 hours on
  clock-change days), with each person's hour: work, shoulder (awake on a
  working day), off (awake on a day off) or night.
- `hourColumns(referenceZone, day)`: the real hour starts of that day, one
  column each (23 to 25).
- `statusFor(person, start, end)`: how a chosen time sits with someone:
  working, early, late, day off or night (night wins, then day off).
- `snapToSlot(ms, dayStart)`: the nearest 15-minute step.
- `sharedWindows(slots)`: runs where everyone is working.
- `bestSlots(slots, minutes, 3)`: non-overlapping times ranked by nights,
  then people outside working hours, then time of day.
- `weeklyChanges(referenceZone, meeting, people, weeks)`: for the same
  reference wall-clock time each week, whose local time moves and when.
- `src/domain/planner/ics.ts`: an RFC 5545 event in UTC, text escaped, lines
  folded at 75 octets, URL only http(s).

## Choosing a time

`src/ui/features/planner/range-picker.tsx` (design-system TimeRangePicker):

- One row per person: name, offset from the reference zone, their local
  range, status and date, then their hour cells across the reference day.
- Dragging on the hours draws a new range; dragging the band moves it;
  dragging an edge resizes it. Steps are 15 minutes, the range stays inside
  the day and is never shorter than 15 minutes. A click or tap picks that
  hour. On touch, a drag scrolls the board instead.
- With the band focused, arrow keys move it 15 minutes (Shift: an hour),
  Home and End jump to the day's edges; on an edge handle they resize.
- Previous day, next day and Today keep the time of day and the length.
- Start and Length menus set the range without a pointer.
- Use this time moves the app to it; the range can also go out as an .ics
  file, a Google Calendar or Outlook.com link, plain text for each person,
  or a meeting link.

## Invariants

- I1. All times come from instants and the browser's zone rules: no stored
  offsets.
- I2. Names and hours are validated (40 characters, no control or
  bidirectional-override characters; hours span at least an hour; days 0-6).
- I3. A meeting link carries the instant; whoever opens it sees it first in
  their own zone.
- I4. Calendar files and links are made on the device. The Google Calendar
  and Outlook.com links only open those sites with the event filled in;
  nothing is sent until the user saves it there.

## Acceptance scenarios

```gherkin
Scenario: Shared hours for a four-city team across clock changes (dst)
  Given New York, São Paulo, London and Berlin working 09:00 to 17:00 every day
  Then the shared window is 14:00-16:00 UTC in January
  And 13:00-16:00 UTC on 8 March 2026 (US changes)
  And 13:00-15:00 UTC on 29 March 2026 (EU changes, a 23-hour London day)
  And 13:00-16:00 UTC on 25 October 2026 (EU changes back, 25 hours)
  And 14:00-16:00 UTC on 1 November 2026 (US changes back)

Scenario: Opens on the best hour
  Given the planner for Monday 9 March 2026, London with New York and Berlin
  Then the chosen time is "Mon 9 Mar, 1:00 – 2:00 PM London · 1 h"
  And it says "Everyone working"

Scenario: Drag to choose a time
  When the user drags from 2:00 PM to 5:30 PM London
  Then it says "2:00 – 5:30 PM London · 3 h 30 min" and "2 outside working hours"
  And Berlin's row says Late, 3:00 – 6:30 PM

Scenario: Keyboard
  When the band is focused and the user presses Shift+Right
  Then the time is 2:00 – 3:00 PM London
  When the user chooses Use this time
  Then the reference card shows 2:00 PM

Scenario: The range never leaves the day or drops under 15 minutes (edge, limit)
  When the user drags an edge past the other edge, or moves the band past midnight
  Then the range stays at least 15 minutes long and inside the day

Scenario: Clock-change days have 23 or 25 columns (dst)
  Given London on 29 March 2026 and on 25 October 2026
  Then the board shows 23 and 25 hour columns

Scenario: A day off is not a working day (edge)
  Given someone working Monday to Friday
  Then a Sunday afternoon shows "Day off" for them, not "Working"

Scenario: Weekly meeting warning (dst)
  Then it warns that from Mon 30 Mar the meeting moves from 9:00 AM to 8:00 AM for New York City

Scenario: No shared hours (edge)
  Given Dhaka and Los Angeles
  Then no hours are outlined, and the best times keep both out of their night

Scenario: Calendar file and links
  When the user downloads the chosen time
  Then an .ics file downloads with DTSTART and DTEND in UTC
  And the Google Calendar and Outlook.com links carry the same UTC times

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
