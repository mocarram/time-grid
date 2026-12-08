import { fireEvent, render, screen } from "@testing-library/react";
import { ErrorScreen } from "@ui/features/error-screen";

describe("ErrorScreen (error)", () => {
  it("explains the failure and offers to try again", () => {
    const reset = vi.fn();
    render(<ErrorScreen reset={reset} />);
    expect(screen.getByRole("heading", { name: "Something went wrong" })).toBeInTheDocument();
    expect(screen.getByText(/loses nothing/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(reset).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "Reload the page" })).toBeInTheDocument();
  });
});
