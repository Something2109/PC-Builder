import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { DynamicObjectForm } from "./DynamicObjectForm";

const schema = z.object({
  socket: z.string(),
  cores: z.number(),
  unlocked: z.boolean(),
});

describe("DynamicObjectForm", () => {
  it("renders fields with labels (falling back to key), edits them, and submits", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <DynamicObjectForm
        schema={schema}
        labels={{ socket: "Socket", cores: "Total Cores" }}
        pending={false}
        defaultValue={{ socket: "AM4", cores: 6, unlocked: false }}
        onSubmit={onSubmit}
      />
    );

    expect(screen.getByRole("cell", { name: "Socket" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "Total Cores" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "unlocked" })).toBeInTheDocument();

    const socketInput = screen.getByPlaceholderText("Socket");
    const coresInput = screen.getByPlaceholderText("Total Cores");
    const checkbox = screen.getByRole("checkbox");

    await user.clear(socketInput);
    await user.type(socketInput, "AM5");
    await user.clear(coresInput);
    await user.type(coresInput, "8");
    await user.click(checkbox);

    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({ socket: "AM5", cores: 8, unlocked: true })
    );
  });

  it("calls onDelete and shows Saving... while pending", async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn();

    const { rerender } = render(
      <DynamicObjectForm
        schema={schema}
        labels={{}}
        pending={false}
        defaultValue={{ socket: "AM5", cores: 8, unlocked: false }}
        onSubmit={vi.fn()}
        onDelete={onDelete}
      />
    );

    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(onDelete).toHaveBeenCalledOnce();

    rerender(
      <DynamicObjectForm
        schema={schema}
        labels={{}}
        pending
        defaultValue={{ socket: "AM5", cores: 8, unlocked: false }}
        onSubmit={vi.fn()}
        onDelete={onDelete}
      />
    );
    expect(screen.getByText("Saving...")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save" })).not.toBeInTheDocument();
  });
});
