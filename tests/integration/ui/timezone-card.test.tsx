import { buildTimezoneData } from "@domain/workspace/operations";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TimezoneCard } from "@ui/features/timezone-card";
import { describe, expect, it, vi } from "vitest";

const tokyo = buildTimezoneData({
  id: "tokyo-1",
  city: "Tokyo",
  country: "Japan",
  timezone: "Asia/Tokyo",
});

describe("TimezoneCard", () => {
  it("renders city, country, and time in the target zone", () => {
    render(
      <TimezoneCard
        timezone={tokyo}
        instantUtc="2025-07-04T16:00:00.000Z"
        isReference
      />,
    );
    expect(screen.getByText("Tokyo")).toBeInTheDocument();
    // 16:00 UTC + 9h = 01:00 next day Tokyo
    expect(screen.getByText("1:00 AM")).toBeInTheDocument();
    expect(screen.getByText("Japan")).toBeInTheDocument();
  });

  it("keeps the full city name and truncates with CSS, not a character count", () => {
    const long = buildTimezoneData({
      id: "long",
      city: "New South Wales Capital",
      country: "Australia",
      timezone: "Australia/Sydney",
    });
    render(<TimezoneCard timezone={long} instantUtc="2025-07-04T00:00:00.000Z" />);
    const name = screen.getByText("New South Wales Capital");
    expect(name).toHaveClass("tg-tz-card__name"); // text-overflow: ellipsis in bundle.css
  });

  it("calls onSetAsReference when the home button is clicked", async () => {
    const onSetRef = vi.fn();
    const onRemove = vi.fn();
    render(
      <TimezoneCard
        timezone={tokyo}
        instantUtc="2025-07-04T16:00:00.000Z"
        onSetAsReference={onSetRef}
        onRemove={onRemove}
      />,
    );
    const button = screen.getByRole("button", { name: /Set Tokyo as reference/i });
    await userEvent.click(button);
    expect(onSetRef).toHaveBeenCalledOnce();
    expect(onRemove).not.toHaveBeenCalled();
  });

  it("opens a confirmation dialog before removing", async () => {
    const onRemove = vi.fn();
    render(
      <TimezoneCard
        timezone={tokyo}
        instantUtc="2025-07-04T16:00:00.000Z"
        onRemove={onRemove}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: /Remove Tokyo/i }));
    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText(/Tokyo, Japan/)).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: /^Remove$/ }));
    expect(onRemove).toHaveBeenCalledOnce();
  });

  it("shows the abbreviation TZ pill for abbreviation kind", () => {
    const pst = buildTimezoneData({
      city: "PST",
      country: "US West Coast",
      timezone: "America/Los_Angeles",
      kind: "abbreviation",
      abbreviation: "PST",
      region: "US West Coast",
    });
    render(<TimezoneCard timezone={pst} instantUtc="2025-01-15T20:00:00.000Z" />);
    expect(screen.getByText("TZ")).toBeInTheDocument();
  });

  it("renders without action buttons when no callbacks are provided", () => {
    render(<TimezoneCard timezone={tokyo} instantUtc="2025-07-04T16:00:00.000Z" isReference />);
    expect(screen.queryByRole("button", { name: /Remove/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Set .* as reference/i })).not.toBeInTheDocument();
  });
});

describe("TimezoneCard relative to the reference", () => {
  const dhaka = buildTimezoneData({ id: "dhaka", city: "Dhaka", country: "Bangladesh", timezone: "Asia/Dhaka" });
  const london = buildTimezoneData({ id: "london", city: "London", country: "United Kingdom", timezone: "Europe/London" });

  it("shows the offset from the reference, spelled out for screen readers", () => {
    // 2026-07-01: Tokyo UTC+9, Dhaka UTC+6.
    render(<TimezoneCard timezone={tokyo} reference={dhaka} instantUtc="2026-07-01T06:00:00.000Z" />);
    expect(screen.getByText("+3h")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("3 hours ahead of Dhaka")).toHaveClass("sr-only");
  });

  it("marks a card that is on the next calendar day", () => {
    // 20:00 in Dhaka is 23:00 in Tokyo the same day; 22:00 in Dhaka is 01:00 next day.
    render(<TimezoneCard timezone={tokyo} reference={dhaka} instantUtc="2026-07-01T16:00:00.000Z" />);
    expect(screen.getByText("Tomorrow")).toBeInTheDocument();
  });

  it("warns when the zone's clocks change within a week (edge)", () => {
    // London goes back an hour at 01:00 UTC on Sunday 25 October 2026.
    render(<TimezoneCard timezone={london} reference={dhaka} instantUtc="2026-10-22T12:00:00.000Z" />);
    expect(screen.getByText("Clocks go back Sun")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("Clocks go back 1 hour on Sunday 25th October")).toHaveClass("sr-only");
  });

  it("shows no clock-change warning for a zone without DST (negative)", () => {
    render(<TimezoneCard timezone={dhaka} reference={london} instantUtc="2026-10-22T12:00:00.000Z" />);
    expect(screen.queryByText(/Clocks go/)).not.toBeInTheDocument();
  });
});
