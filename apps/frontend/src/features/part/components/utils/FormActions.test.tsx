import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { FormActions } from "./FormActions";

describe("FormActions", () => {
  it("shows only Save when not pending and without onDelete", () => {
    render(<FormActions pending={false} />);

    expect(screen.getByRole("button", { name: "Save" })).toHaveAttribute("type", "submit");
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
  });

  it("renders Delete alongside Save and calls onDelete when clicked", async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn();

    render(<FormActions pending={false} onDelete={onDelete} />);

    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(onDelete).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
  });

  it("shows Saving... and hides action buttons while pending", () => {
    render(<FormActions pending onDelete={vi.fn()} />);

    expect(screen.getByText("Saving...")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
  });
});
