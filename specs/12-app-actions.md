# 12 — App actions, settings and notifications

## Purpose

Everything beyond the clock itself sits in one actions menu (the speed dial
above the Add button): share, settings, theme, export, import, help and,
where the browser allows, install. Feedback comes as toasts.

## Settings

Stored on the device (`tg:settings:v1`, Zod-validated, not synced):
12- or 24-hour clock, first day of the week (Sunday, Monday or Saturday),
default working hours (at least one hour long) and theme (Dark, Light,
System). Defaults follow the browser's locale where it says.

## Invariants

- I1. The speed dial is a menu: arrow keys move, Escape closes and returns
  focus to its button, labels are always visible.
- I2. Toasts are announced through polite and assertive live regions that
  exist before any toast; a toast with an action stays at least 6 seconds and
  pauses while hovered or focused.
- I3. Removing a zone is immediate and undoable; deleting a workspace still
  asks first.
- I4. Export writes `timegrid-workspaces-YYYY-MM-DD.json` (`app`, `kind`,
  `v: 1`, workspaces without ids or stored offsets).
- I5. Import reads at most 1 MB, parses JSON and validates it strictly; it
  only adds workspaces (fresh ids, clashing names marked "(imported)") up to
  the 50-workspace limit.
- I6. A store failure (duplicate, full workspace, storage full) is reported
  in words, never silently dropped.

## Acceptance scenarios

```gherkin
Scenario: Share the current view
  When the user chooses Share view
  Then the link is copied and a toast says "Share link copied"

Scenario: Switch to a 24-hour clock
  When the user picks 24-hour in Settings
  Then every card shows times like 18:54

Scenario: Change working hours
  When the user sets 08:00 to 16:00
  Then the slider's shaded band covers 08:00 to 16:00

Scenario: Export and import back
  When the user exports and imports the file
  Then a toast says "Imported 1 workspace" and the workspace list grows

Scenario: Import a file that is not a backup (invalid)
  When the user imports a JSON file without the TimeGrid header
  Then a toast says "That isn't a TimeGrid backup" and nothing changes

Scenario: Import an oversized file (limit)
  When the file is larger than 1 MB
  Then it is refused before it is read

Scenario: Import a tampered file (tamper)
  Given a backup with an unknown key, an invalid zone or a "__proto__" key
  Then it is refused and no object prototype is changed

Scenario: Working hours shorter than an hour are refused (invalid)
  When the end is set less than an hour after the start
  Then the change is ignored

Scenario: Add a duplicate city (duplicate)
  When the user adds a city already in the workspace
  Then a toast says "Already in this workspace"

Scenario: Install on Chromium
  Given the browser offered an install prompt
  Then the menu shows Install app, which opens the browser's prompt

Scenario: Install on iOS (fallback)
  Given Safari on iOS, not yet installed
  Then Install app explains Share, then Add to Home Screen
```
