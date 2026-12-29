import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import ErrorPanel from "./ErrorPanel";

describe("ErrorPanel", () => {
  it("displays the error message and calls reset when the user retries", async () => {
    const user = userEvent.setup();
    const reset = vi.fn();

    render(<ErrorPanel text="Could not load parts" reset={reset} />);

    expect(screen.getByRole("img", { name: "error logo" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Could not load parts" })
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again ?" }));
    expect(reset).toHaveBeenCalledTimes(1);
  });
});
