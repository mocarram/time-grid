import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { notify, Toaster } from "@ui/ds";
import { copyShareLink } from "@ui/features/share";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => vi.useRealTimers());

describe("toasts", () => {
  it("announces through a live region that exists before the toast", () => {
    render(<Toaster />);
    const status = screen.getByRole("status");
    expect(status).toBeEmptyDOMElement();
    act(() => void notify({ title: "Share link copied", description: "Anyone can open it." }));
    expect(status).toHaveTextContent("Share link copied. Anyone can open it.");
  });

  it("uses the assertive region for failures", () => {
    render(<Toaster />);
    act(() => void notify({ tone: "danger", title: "Couldn't save" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Couldn't save");
  });

  it("runs the action once and closes (Undo)", async () => {
    const undo = vi.fn();
    render(<Toaster />);
    act(() => void notify({ title: "Removed Tokyo", action: { label: "Undo", onSelect: undo } }));
    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(undo).toHaveBeenCalledOnce();
    expect(screen.queryByRole("button", { name: "Undo" })).not.toBeInTheDocument();
  });

  it("closes on its own after its time (timeout)", () => {
    vi.useFakeTimers();
    render(<Toaster />);
    act(() => void notify({ title: "Back online" }));
    expect(screen.getByText("Back online", { selector: ".tg-toast__title" })).toBeInTheDocument();
    act(() => void vi.advanceTimersByTime(4100));
    expect(screen.queryByText("Back online", { selector: ".tg-toast__title" })).not.toBeInTheDocument();
  });
});

describe("copyShareLink", () => {
  it("copies the URL", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    await expect(copyShareLink("https://timegrid.app/?v=2&payload=abc")).resolves.toBe("copied");
    expect(writeText).toHaveBeenCalledWith("https://timegrid.app/?v=2&payload=abc");
  });

  it("does nothing without a link (negative)", async () => {
    const writeText = vi.fn();
    Object.assign(navigator, { clipboard: { writeText } });
    await expect(copyShareLink(null)).resolves.toBe("nothing");
    expect(writeText).not.toHaveBeenCalled();
  });

  it("falls back to a prompt when the clipboard is blocked (fallback)", async () => {
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockRejectedValue(new Error("denied")) } });
    const prompt = vi.spyOn(window, "prompt").mockImplementation(() => "");
    await expect(copyShareLink("https://x.test/?v=2")).resolves.toBe("prompted");
    expect(prompt).toHaveBeenCalled();
  });
});
