import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import CPUBlockSocketSupportForm from "./CPUBlockSocketSupport";

describe("CPUBlockSocketSupportForm", () => {
  it("adds, edits, removes sockets and submits the updated list", async () => {
    const onSubmit = vi.fn();
    render(
      <CPUBlockSocketSupportForm
        pending={false}
        defaultValue={[{ socket: "AM5" }]}
        onSubmit={onSubmit}
      />
    );

    expect(screen.getByText("Socket Support")).toBeInTheDocument();
    expect(screen.getByDisplayValue("AM5")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    const inputs = screen.getAllByRole("textbox");
    expect(inputs).toHaveLength(2);
    await userEvent.type(inputs[1], "LGA1700");

    await userEvent.click(screen.getAllByRole("button", { name: "x" })[0]);
    expect(screen.queryByDisplayValue("AM5")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith([{ socket: "LGA1700" }]));
  });

  it("shows Delete when onDelete is given and shows Saving when pending", async () => {
    const onDelete = vi.fn();
    const { rerender } = render(
      <CPUBlockSocketSupportForm
        pending={false}
        defaultValue={[{ socket: "AM5" }]}
        onSubmit={() => {}}
        onDelete={onDelete}
      />
    );

    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(onDelete).toHaveBeenCalledOnce();

    rerender(
      <CPUBlockSocketSupportForm
        pending
        defaultValue={[{ socket: "AM5" }]}
        onSubmit={() => {}}
        onDelete={onDelete}
      />
    );
    expect(screen.getByText("Saving...")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save" })).not.toBeInTheDocument();
  });
});
