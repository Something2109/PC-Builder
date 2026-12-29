import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { NotificationBar } from "./NotificationBar";

describe("NotificationBar", () => {
  it("shows the message and calls remove when dismissed", async () => {
    const user = userEvent.setup();
    const remove = vi.fn();

    render(<NotificationBar message="Build saved" remove={remove} alert={false} />);

    expect(screen.getByText("Build saved")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "X" }));
    expect(remove).toHaveBeenCalledTimes(1);
  });
});
