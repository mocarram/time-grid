import {
  hourColumns,
  planDay,
  startOfDay,
  toParticipant,
} from "@domain/planner/planner";
import { buildTimezoneData } from "@domain/workspace/operations";
import { fireEvent, render, screen } from "@testing-library/react";
import { formatRange } from "@ui/features/planner/format";
import { type Range, RangePicker } from "@ui/features/planner/range-picker";
import { useState } from "react";
import { describe, expect, it } from "vitest";

const day = { year: 2026, month: 3, day: 9 }; // Monday
const zone = "Europe/London";
const people = [
  toParticipant(
    buildTimezoneData({
      id: "l",
      city: "London",
      country: "United Kingdom",
      timezone: zone,
    }),
    { workStart: 540, workEnd: 1020 }
  ),
  toParticipant(
    buildTimezoneData({
      id: "n",
      city: "New York",
      country: "United States",
      timezone: "America/New_York",
    }),
    { workStart: 540, workEnd: 1020 }
  ),
];
const dayStart = startOfDay(zone, day);
const H = 3_600_000;

function Harness({ initial }: { initial: Range }) {
  const [range, setRange] = useState(initial);
  return (
    <>
      <RangePicker
        rows={people.map(p => ({ person: p, title: p.name, sub: "" }))}
        referenceCity="London"
        columns={hourColumns(zone, day)}
        dayStart={dayStart}
        dayEnd={dayStart + 24 * H}
        slots={planDay(zone, day, people)}
        range={range}
        onChange={setRange}
        hour12
        now={dayStart}
      />
      <output data-testid="range">
        {formatRange(range.start, range.end, zone, true)}
      </output>
    </>
  );
}

const shown = () => screen.getByTestId("range").textContent;

describe("RangePicker", () => {
  it("shows each person's local range and status", () => {
    render(
      <Harness initial={{ start: dayStart + 13 * H, end: dayStart + 14 * H }} />
    );
    expect(screen.getAllByText("1:00 – 2:00 PM").length).toBeGreaterThan(0); // London
    expect(screen.getByText("9:00 – 10:00 AM")).toBeInTheDocument(); // New York (EDT since 8 March)
    expect(screen.getAllByText("Working")).toHaveLength(2);
  });

  it("moves with the arrow keys, by an hour with Shift", () => {
    render(
      <Harness initial={{ start: dayStart + 13 * H, end: dayStart + 14 * H }} />
    );
    const band = screen.getByRole("group", { name: /Chosen time/ });
    fireEvent.keyDown(band, { key: "ArrowRight" });
    expect(shown()).toBe("1:15 – 2:15 PM");
    fireEvent.keyDown(band, { key: "ArrowLeft", shiftKey: true });
    expect(shown()).toBe("12:15 – 1:15 PM");
  });

  it("resizes from a handle and never goes under 15 minutes (limit)", () => {
    render(
      <Harness initial={{ start: dayStart + 13 * H, end: dayStart + 14 * H }} />
    );
    const end = screen.getByRole("button", { name: /^End/ });
    fireEvent.keyDown(end, { key: "ArrowRight", shiftKey: true });
    expect(shown()).toBe("1:00 – 3:00 PM");
    for (let i = 0; i < 20; i++) fireEvent.keyDown(end, { key: "ArrowLeft" });
    expect(shown()).toBe("1:00 – 1:15 PM");
  });

  it("stays inside the day at both edges (edge)", () => {
    render(
      <Harness initial={{ start: dayStart + 23 * H, end: dayStart + 24 * H }} />
    );
    const band = screen.getByRole("group", { name: /Chosen time/ });
    fireEvent.keyDown(band, { key: "ArrowRight", shiftKey: true });
    expect(shown()).toBe("11:00 PM – 12:00 AM");
    fireEvent.keyDown(band, { key: "Home" });
    expect(shown()).toBe("12:00 – 1:00 AM");
  });
});

describe("formatRange", () => {
  it("says AM or PM once when both ends share it", () => {
    expect(formatRange(dayStart + 15 * H, dayStart + 16 * H, zone, true)).toBe(
      "3:00 – 4:00 PM"
    );
    expect(formatRange(dayStart + 11 * H, dayStart + 13 * H, zone, true)).toBe(
      "11:00 AM – 1:00 PM"
    );
    expect(formatRange(dayStart + 15 * H, dayStart + 16 * H, zone, false)).toBe(
      "15:00 – 16:00"
    );
  });

  it("marks a range that ends the next day, but not one ending at midnight (edge)", () => {
    expect(formatRange(dayStart + 23 * H, dayStart + 25 * H, zone, true)).toBe(
      "11:00 PM – 1:00 AM (+1 day)"
    );
    expect(formatRange(dayStart + 23 * H, dayStart + 24 * H, zone, true)).toBe(
      "11:00 PM – 12:00 AM"
    );
  });
});
