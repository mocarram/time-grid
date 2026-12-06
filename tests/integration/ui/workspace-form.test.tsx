import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { WorkspaceForm } from "@ui/features/workspace-form";
import { describe, expect, it, vi } from "vitest";

describe("WorkspaceForm", () => {
  it("submits trimmed, validated values", async () => {
    const onSubmit = vi.fn();
    render(<WorkspaceForm submitLabel="Create" onSubmit={onSubmit} onCancel={() => {}} />);
    await userEvent.type(screen.getByRole("textbox", { name: "Name" }), "  Product team ");
    await userEvent.click(screen.getByRole("radio", { name: "Green" }));
    await userEvent.click(screen.getByRole("button", { name: "Create" }));
    expect(onSubmit).toHaveBeenCalledWith({ name: "Product team", color: "green", icon: "Users" });
  });

  it("marks an empty name invalid and links the error (negative)", async () => {
    const onSubmit = vi.fn();
    render(<WorkspaceForm submitLabel="Create" onSubmit={onSubmit} onCancel={() => {}} />);
    await userEvent.click(screen.getByRole("button", { name: "Create" }));
    const name = screen.getByRole("textbox", { name: "Name" });
    expect(name).toHaveAttribute("aria-invalid", "true");
    const errorId = name.getAttribute("aria-describedby");
    expect(errorId).toBeTruthy();
    expect(document.getElementById(errorId!)?.textContent).not.toBe("");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("moves the colour choice with the arrow keys, one tab stop for the group", async () => {
    render(<WorkspaceForm submitLabel="Create" onSubmit={() => {}} onCancel={() => {}} />);
    const blue = screen.getByRole("radio", { name: "Blue" });
    expect(blue).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("radio", { name: "Green" })).toHaveAttribute("tabindex", "-1");
    blue.focus();
    await userEvent.keyboard("{ArrowRight}");
    const green = screen.getByRole("radio", { name: "Green" });
    expect(green).toHaveAttribute("aria-checked", "true");
    expect(green).toHaveFocus();
    await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(screen.getByRole("radio", { name: "Red" })).toHaveAttribute("aria-checked", "true");
  });
});
