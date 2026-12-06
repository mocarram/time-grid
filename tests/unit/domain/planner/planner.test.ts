import { buildIcs, escapeText, foldLine } from "@domain/planner/ics";
import {
  bestSlots,
  hourColumns,
  kindAt,
  type Participant,
  planDay,
  sharedWindows,
  snapToSlot,
  startOfDay,
  statusFor,
  WEEKDAYS,
  weeklyChanges,
} from "@domain/planner/planner";
import { describe, expect, it } from "vitest";

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const person = (
  id: string,
  zone: string,
  workDays: readonly number[] = ALL_DAYS
): Participant => ({
  id,
  name: id,
  zone,
  workStart: 9 * 60,
  workEnd: 17 * 60,
  workDays,
});
// A four-zone team, London as the reference. Brazil has had no DST since 2019.
const team = (days: readonly number[] = ALL_DAYS) => [
  person("New York", "America/New_York", days),
  person("São Paulo", "America/Sao_Paulo", days),
  person("London", "Europe/London", days),
  person("Berlin", "Europe/Berlin", days),
];
const utc = (iso: string) => Date.parse(iso);
const windows = (y: number, m: number, d: number) =>
  sharedWindows(
    planDay("Europe/London", { year: y, month: m, day: d }, team())
  ).map(w => [
    new Date(w.start).toISOString().slice(11, 16),
    new Date(w.end).toISOString().slice(11, 16),
  ]);

describe("shared working hours on DST transition days (2026)", () => {
  it("winter baseline: 14:00 to 16:00 UTC", () => {
    expect(windows(2026, 1, 12)).toEqual([["14:00", "16:00"]]);
  });

  it("US springs forward (Sun 8 Mar): New York starts at 13:00 UTC, so 13:00 to 16:00", () => {
    expect(windows(2026, 3, 8)).toEqual([["13:00", "16:00"]]);
  });

  it("EU springs forward (Sun 29 Mar, a 23-hour London day): 13:00 to 15:00 UTC", () => {
    expect(
      planDay("Europe/London", { year: 2026, month: 3, day: 29 }, team())
    ).toHaveLength(23 * 4);
    expect(windows(2026, 3, 29)).toEqual([["13:00", "15:00"]]);
  });

  it("EU falls back (Sun 25 Oct, a 25-hour London day): 13:00 to 16:00 UTC", () => {
    expect(
      planDay("Europe/London", { year: 2026, month: 10, day: 25 }, team())
    ).toHaveLength(25 * 4);
    expect(windows(2026, 10, 25)).toEqual([["13:00", "16:00"]]);
  });

  it("US falls back (Sun 1 Nov): back to 14:00 to 16:00 UTC", () => {
    expect(windows(2026, 11, 1)).toEqual([["14:00", "16:00"]]);
  });
});

describe("planDay and kinds", () => {
  it("starts the day at local midnight in the reference zone", () => {
    expect(
      new Date(
        startOfDay("Asia/Kolkata", { year: 2026, month: 6, day: 1 })
      ).toISOString()
    ).toBe("2026-05-31T18:30:00.000Z");
    expect(
      new Date(
        startOfDay("America/New_York", { year: 2026, month: 3, day: 8 })
      ).toISOString()
    ).toBe("2026-03-08T05:00:00.000Z");
  });

  it("knows work, awake and night hours, and weekends", () => {
    const p = person("Dhaka", "Asia/Dhaka", WEEKDAYS);
    expect(kindAt(p, new Date(utc("2026-06-01T04:00:00Z")))).toBe("work"); // Mon 10:00
    expect(kindAt(p, new Date(utc("2026-06-01T13:00:00Z")))).toBe("shoulder"); // Mon 19:00
    expect(kindAt(p, new Date(utc("2026-06-01T18:00:00Z")))).toBe("night"); // Tue 00:00
    expect(kindAt(p, new Date(utc("2026-06-07T04:00:00Z")))).toBe("off"); // Sun 10:00, not a workday
    expect(kindAt(p, new Date(utc("2026-06-06T18:00:00Z")))).toBe("night"); // Sun 00:00: night wins over a day off
  });

  it("finds no shared window when there is none (negative)", () => {
    const slots = planDay("Asia/Dhaka", { year: 2026, month: 6, day: 1 }, [
      person("Dhaka", "Asia/Dhaka"),
      person("LA", "America/Los_Angeles"),
    ]);
    expect(sharedWindows(slots)).toEqual([]);
  });
});

describe("bestSlots", () => {
  it("puts an all-working hour first and never overlaps picks", () => {
    const slots = planDay(
      "Europe/London",
      { year: 2026, month: 1, day: 12 },
      team()
    );
    const best = bestSlots(slots, 60, 3);
    expect(best[0]).toMatchObject({ nights: 0, outside: 0 });
    expect(new Date(best[0]!.start).toISOString()).toBe(
      "2026-01-12T14:00:00.000Z"
    );
    for (let i = 1; i < best.length; i++)
      expect(
        best[i]!.start >= best[i - 1]!.end || best[i]!.end <= best[i - 1]!.start
      ).toBe(true);
  });

  it("avoids anyone's night when no time suits everyone (edge)", () => {
    const people = [
      person("Dhaka", "Asia/Dhaka"),
      person("LA", "America/Los_Angeles"),
    ];
    const slots = planDay(
      "Asia/Dhaka",
      { year: 2026, month: 6, day: 1 },
      people
    );
    const [best] = bestSlots(slots, 30, 1);
    expect(best).toMatchObject({ nights: 0, outside: 1 });
  });

  it("returns nothing for an empty team (no-op)", () => {
    expect(
      sharedWindows(planDay("UTC", { year: 2026, month: 1, day: 1 }, []))
    ).toEqual([]);
  });
});

describe("weeklyChanges", () => {
  it("warns that a Monday 14:00 London meeting moves for New York, then São Paulo", () => {
    const changes = weeklyChanges(
      "Europe/London",
      utc("2026-03-02T14:00:00Z"),
      team(WEEKDAYS),
      5
    );
    const summary = changes.map(
      c =>
        `${new Date(c.from).toISOString().slice(0, 10)} ${c.name} ${c.before / 60}->${c.after / 60}`
    );
    expect(summary).toEqual([
      "2026-03-09 New York 9->10", // US changed on 8 Mar
      "2026-03-30 New York 10->9", // UK changed on 29 Mar: 14:00 BST is 13:00 UTC
      "2026-03-30 São Paulo 11->10",
    ]);
  });

  it("reports nothing for zones that never change (no-op)", () => {
    expect(
      weeklyChanges(
        "Asia/Dhaka",
        utc("2026-03-02T08:00:00Z"),
        [person("Tokyo", "Asia/Tokyo")],
        8
      )
    ).toEqual([]);
  });
});

describe("ics", () => {
  it("builds a valid event in UTC with CRLF lines", () => {
    const ics = buildIcs({
      uid: "abc@timegrid",
      title: "Team sync",
      start: utc("2026-03-09T14:00:00Z"),
      end: utc("2026-03-09T15:00:00Z"),
      now: utc("2026-03-01T00:00:00Z"),
      url: "https://timegrid.app/?v=2",
    });
    expect(ics.split("\r\n")).toEqual(
      expect.arrayContaining([
        "BEGIN:VEVENT",
        "DTSTART:20260309T140000Z",
        "DTEND:20260309T150000Z",
        "DTSTAMP:20260301T000000Z",
        "URL:https://timegrid.app/?v=2",
      ])
    );
    expect(ics.endsWith("\r\n")).toBe(true);
    expect(ics.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
  });

  it("escapes text so it cannot inject properties (tamper)", () => {
    expect(escapeText("a,b;c\\d\nEND:VEVENT\r\nX")).toBe(
      "a\\,b\;c\\\\d\\nEND:VEVENT\\nX"
    );
    const ics = buildIcs({
      uid: "u",
      title: "x\r\nATTENDEE:evil",
      start: 0,
      end: 1,
      now: 0,
      url: "javascript:alert(1)",
    });
    expect(ics).not.toMatch(/\r\nATTENDEE/);
    expect(ics).not.toMatch(/URL:/);
  });

  it("folds long lines at 75 octets without splitting characters (limit)", () => {
    const folded = foldLine(`SUMMARY:${"é".repeat(80)}`);
    for (const line of folded.split("\r\n"))
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(folded.replace(/\r\n /g, "")).toBe(`SUMMARY:${"é".repeat(80)}`);
  });
});

describe("statusFor and hour columns", () => {
  const dhaka = person("Dhaka", "Asia/Dhaka", WEEKDAYS);
  const range = (fromIso: string, hours: number) =>
    [utc(fromIso), utc(fromIso) + hours * 3_600_000] as const;

  it("names how a time sits with someone", () => {
    expect(statusFor(dhaka, ...range("2026-06-01T04:00:00Z", 1))).toBe(
      "working"
    ); // Mon 10-11
    expect(statusFor(dhaka, ...range("2026-06-01T02:00:00Z", 1))).toBe("early"); // Mon 8-9
    expect(statusFor(dhaka, ...range("2026-06-01T10:30:00Z", 1))).toBe("late"); // Mon 16:30-17:30
    expect(statusFor(dhaka, ...range("2026-06-07T04:00:00Z", 1))).toBe(
      "day-off"
    ); // Sun 10-11
    expect(statusFor(dhaka, ...range("2026-06-01T15:30:00Z", 1))).toBe("night"); // Mon 21:30-22:30
  });

  it("counts real hours on clock-change days (dst)", () => {
    expect(
      hourColumns("Europe/London", { year: 2026, month: 3, day: 29 })
    ).toHaveLength(23);
    expect(
      hourColumns("Europe/London", { year: 2026, month: 10, day: 25 })
    ).toHaveLength(25);
    expect(
      hourColumns("Asia/Dhaka", { year: 2026, month: 3, day: 29 })
    ).toHaveLength(24);
  });

  it("snaps to 15-minute steps (edge)", () => {
    const start = utc("2026-06-01T00:00:00Z");
    expect(snapToSlot(start + 7 * 60_000, start) - start).toBe(0);
    expect(snapToSlot(start + 8 * 60_000, start) - start).toBe(15 * 60_000);
  });
});
