import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";

import {
  GenericInputForm,
  GenericListInputForm,
  GenericSingleInputForm,
  mapChange,
} from "./TanstackForm";

describe("mapChange", () => {
  it("maps nullish values to empty string and empty input back to null", () => {
    const handleChange = vi.fn();
    const mapped = mapChange<{ note: string | null }, "note">({
      state: { value: null } as never,
      handleChange,
    });

    expect(mapped.value).toBe("");
    mapped.onChange({ target: { value: "hello" } });
    expect(handleChange).toHaveBeenCalledWith("hello");

    mapped.onChange({ target: { value: "" } });
    expect(handleChange).toHaveBeenCalledWith(null);
  });
});

describe("GenericInputForm", () => {
  it("submits valid form values and handles delete and pending states", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const onDelete = vi.fn();

    const Form = GenericInputForm<{ title: string }>(
      ({ form }) => (
        <form.Field name="title">
          {(field) => <input aria-label="Title" name={field.name} {...mapChange(field)} />}
        </form.Field>
      ),
      z.object({ title: z.string().min(1) })
    );

    const { rerender } = render(
      <Form
        pending={false}
        defaultValue={{ title: "One" }}
        onSubmit={onSubmit}
        onDelete={onDelete}
      />
    );

    await user.clear(screen.getByLabelText("Title"));
    await user.type(screen.getByLabelText("Title"), "Two");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ title: "Two" }));

    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(onDelete).toHaveBeenCalledOnce();

    rerender(<Form pending defaultValue={{ title: "Two" }} onSubmit={onSubmit} />);
    expect(screen.getByText("Saving...")).toBeInTheDocument();
  });
});

describe("GenericSingleInputForm", () => {
  it("renders labeled rows and blocks invalid edits until valid", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    const Form = GenericSingleInputForm<{ name: string }>(
      {
        name: (field) => (
          <input
            aria-label="Name input"
            name={field.name}
            value={field.state.value ?? ""}
            onChange={(e) => field.handleChange(e.target.value)}
          />
        ),
      },
      { name: "Name" },
      z.object({ name: z.string().min(2) })
    );

    render(<Form pending={false} defaultValue={{ name: "AB" }} onSubmit={onSubmit} />);
    expect(screen.getByRole("cell", { name: "Name" })).toBeInTheDocument();

    // Clearing triggers the onChange validator (min length 2).
    await user.clear(screen.getByLabelText("Name input"));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText("Name input"), "XY");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ name: "XY" }));
  });
});

describe("GenericListInputForm", () => {
  it("submits the edited list of items", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    const Form = GenericListInputForm<{ name: string }>(
      ({ form }) => (
        <form.Field name="items" mode="array">
          {(field) => (
            <button type="button" onClick={() => field.pushValue({ name: "Added" })}>
              Add item
            </button>
          )}
        </form.Field>
      ),
      z.object({ name: z.string().min(1) })
    );

    render(<Form pending={false} defaultValue={[{ name: "First" }]} onSubmit={onSubmit} />);

    await user.click(screen.getByRole("button", { name: "Add item" }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith([{ name: "First" }, { name: "Added" }])
    );
  });
});
