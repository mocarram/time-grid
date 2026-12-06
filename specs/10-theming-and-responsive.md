# 10 — Theming and responsive

## Purpose

Dark (Midnight) is the default theme; Light (Daylight) and System are
offered in Settings and the actions menu. The app adapts cleanly from 360px
to 1440px+.

## Acceptance scenarios

```gherkin
Scenario: Layout at 360px (small mobile)
  Then the workspace selector is full-width
  And the auth button stacks below
  And the timezone grid is single-column
  And the floating Add and Share buttons render in a horizontal row

Scenario: Layout at 768px (tablet)
  Then the workspace selector and auth button align horizontally
  And the timezone grid is two-column

Scenario: Layout at 1280px+ (desktop)
  Then the timezone grid is three-column

Scenario: No horizontal scrollbar at any viewport >= 320px
  Then body overflow-x is hidden and content fits

Scenario: Long city name truncates cleanly
  Given a city name 80 chars long
  Then the full name is in the page (for screen readers and search)
  And the card truncates it with a CSS ellipsis to fit its width, not at a fixed character count
  And the reference card shows the full name

Scenario: Touch device — drag uses long-press, not tap
  Given a touch input with a 250ms threshold
  Then a tap on the drag handle does NOT initiate drag
  And a long-press DOES

Scenario: Theme follows the user's choice
  Given the user picks Light
  Then <html data-theme="daylight"> and the browser theme colour is #f1f5f9
  And on reload the theme is set before the first paint (inline script), with no flash of the dark theme

Scenario: System theme follows the OS (edge)
  Given the user picks System and the OS switches to light mode
  Then the app switches to Light without a reload

Scenario: Both themes meet AA contrast
  Then npm run ds:contrast passes for every text and control pair in Midnight and Daylight

Scenario: A corrupt saved theme falls back to Dark (corrupt)
  Given localStorage holds an unknown theme value
  Then the app renders in Midnight

Scenario: Print stylesheet
  When the user prints
  Then the floating buttons are hidden
  And the grid renders without backgrounds
```
