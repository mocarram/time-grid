import { currentZoneName, LEGACY_ZONES, runtimeZoneName } from "@domain/timezone/aliases";
import { describe, expect, it } from "vitest";

describe("zone aliases", () => {
  it("maps legacy names browsers report to current IANA names", () => {
    expect(currentZoneName("Asia/Calcutta")).toBe("Asia/Kolkata");
    expect(currentZoneName("Europe/Kiev")).toBe("Europe/Kyiv");
    expect(currentZoneName("Asia/Dhaka")).toBe("Asia/Dhaka");
  });

  it("every alias names a zone this runtime can format", () => {
    for (const [legacy, current] of Object.entries(LEGACY_ZONES)) {
      expect(runtimeZoneName(current), `${legacy} -> ${current}`).not.toBeNull();
    }
  });

  it("returns null for a zone no runtime knows (negative)", () => {
    expect(runtimeZoneName("Mars/Olympus_Mons")).toBeNull();
    expect(runtimeZoneName("")).toBeNull();
  });
});
