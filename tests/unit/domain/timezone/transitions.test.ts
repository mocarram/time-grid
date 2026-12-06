import { describeOffsetChange, nextOffsetChange, offsetTransitionsInYear } from "@domain/timezone/transitions";
import { describe, expect, it } from "vitest";

describe("offsetTransitionsInYear", () => {
  it("finds London's two 2026 changes to the minute", () => {
    const t = offsetTransitionsInYear("Europe/London", 2026);
    expect(t.map((x) => x.at.toISOString())).toEqual(["2026-03-29T01:00:00.000Z", "2026-10-25T01:00:00.000Z"]);
    expect(t.map((x) => [x.before, x.after])).toEqual([
      [0, 60],
      [60, 0],
    ]);
  });

  it("finds New York's changes, which fall on different dates from Europe's", () => {
    const t = offsetTransitionsInYear("America/New_York", 2026);
    expect(t.map((x) => x.at.toISOString())).toEqual(["2026-03-08T07:00:00.000Z", "2026-11-01T06:00:00.000Z"]);
  });

  it("handles a 30-minute shift (Lord Howe Island)", () => {
    const t = offsetTransitionsInYear("Australia/Lord_Howe", 2026);
    expect(t).toHaveLength(2);
    expect(t.every((x) => Math.abs(x.after - x.before) === 30)).toBe(true);
  });

  it("returns nothing for zones without DST", () => {
    expect(offsetTransitionsInYear("Asia/Dhaka", 2026)).toEqual([]);
    expect(offsetTransitionsInYear("Asia/Kolkata", 2026)).toEqual([]);
    expect(offsetTransitionsInYear("America/Sao_Paulo", 2026)).toEqual([]);
  });
});

describe("nextOffsetChange", () => {
  it("reports a change inside the window", () => {
    const c = nextOffsetChange("Europe/London", new Date("2026-10-23T08:00:00Z"));
    expect(c?.at.toISOString()).toBe("2026-10-25T01:00:00.000Z");
  });

  it("ignores a change beyond the window", () => {
    expect(nextOffsetChange("Europe/London", new Date("2026-10-10T08:00:00Z"))).toBeNull();
  });

  it("ignores a change that already happened", () => {
    expect(nextOffsetChange("Europe/London", new Date("2026-10-25T02:00:00Z"))).toBeNull();
  });

  it("looks into the next year near New Year", () => {
    const c = nextOffsetChange("Pacific/Auckland", new Date("2026-12-30T00:00:00Z"), 120);
    expect(c?.at.getUTCFullYear()).toBe(2027);
  });
});

describe("describeOffsetChange", () => {
  it("says back or forward with the local weekday", () => {
    const [spring, autumn] = offsetTransitionsInYear("Europe/London", 2026);
    expect(describeOffsetChange(autumn!, "Europe/London")).toEqual({
      short: "Clocks go back Sun",
      long: "Clocks go back 1 hour on Sunday 25th October",
    });
    expect(describeOffsetChange(spring!, "Europe/London").short).toBe("Clocks go forward Sun");
  });
});
