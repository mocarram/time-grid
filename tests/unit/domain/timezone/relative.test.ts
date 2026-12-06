import {
  dayDifference,
  describeOffsetDifference,
  formatOffsetDifference,
  offsetDifferenceMinutes,
} from "@domain/timezone/relative";
import { describe, expect, it } from "vitest";

const AT = new Date("2026-10-23T08:00:00Z"); // 2 PM in Dhaka, 9 AM in London (BST)

describe("offsetDifferenceMinutes", () => {
  it("is computed at the instant, so it follows DST", () => {
    expect(offsetDifferenceMinutes("Europe/London", "Asia/Dhaka", AT)).toBe(-300);
    expect(offsetDifferenceMinutes("Europe/London", "Asia/Dhaka", new Date("2026-12-01T08:00:00Z"))).toBe(-360);
  });
  it("handles quarter-hour zones", () => {
    expect(offsetDifferenceMinutes("Asia/Kathmandu", "Asia/Dhaka", AT)).toBe(-15);
  });
});

describe("formatOffsetDifference", () => {
  it.each([
    [0, "Same time"],
    [180, "+3h"],
    [-300, "−5h"],
    [330, "+5h 30m"],
    [-15, "−0h 15m"],
  ])("%i -> %s", (m, s) => expect(formatOffsetDifference(m)).toBe(s));
});

describe("describeOffsetDifference", () => {
  it("reads naturally", () => {
    expect(describeOffsetDifference(-330, "Dhaka")).toBe("5 hours 30 minutes behind Dhaka");
    expect(describeOffsetDifference(60, "Dhaka")).toBe("1 hour ahead of Dhaka");
    expect(describeOffsetDifference(0, "Dhaka")).toBe("Same time as Dhaka");
  });
});

describe("dayDifference", () => {
  it("knows tomorrow and yesterday across the date line", () => {
    const late = new Date("2026-10-23T20:00:00Z"); // Sat 2 AM in Dhaka, Fri 4 PM in New York
    expect(dayDifference("America/New_York", "Asia/Dhaka", late)).toBe(-1);
    expect(dayDifference("Asia/Dhaka", "America/New_York", late)).toBe(1);
    expect(dayDifference("Europe/London", "Asia/Dhaka", AT)).toBe(0);
  });
});
