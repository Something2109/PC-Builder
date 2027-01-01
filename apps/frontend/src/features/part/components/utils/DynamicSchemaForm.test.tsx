import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { DynamicSchemaForm } from "./DynamicSchemaForm";

describe("DynamicSchemaForm", () => {
  it("renders DynamicObjectForm for a ZodObject schema and submits edits", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const schema = z.object({ name: z.string() });

    render(
      <DynamicSchemaForm
        schema={schema}
        labels={{ name: "Name" }}
        pending={false}
        defaultValue={{ name: "Initial" }}
        onSubmit={onSubmit}
      />
    );

    const input = screen.getByPlaceholderText("Name");
    await user.clear(input);
    await user.type(input, "Updated");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ name: "Updated" }));
  });

  it("shows an error message for unsupported schema types", () => {
    render(
      <DynamicSchemaForm
        schema={z.string()}
        labels={{}}
        pending={false}
        defaultValue={{}}
        onSubmit={vi.fn()}
      />
    );

    expect(screen.getByText("Unsupported spec schema type.")).toBeInTheDocument();
  });
});
