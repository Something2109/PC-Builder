import { FormFactor } from "@pc-builder/shared/interface";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import CaseMainboardSupportForm from "./CaseMainboardSupport";

describe("CaseMainboardSupportForm", () => {
  it("shows checkboxes for all mainboard form factors with initial selections checked", () => {
    render(
      <CaseMainboardSupportForm
        pending={false}
        defaultValue={[{ form_factor: "ATX" }, { form_factor: "Mini-ITX" }]}
        onSubmit={() => {}}
      />
    );

    for (const formFactor of FormFactor.Mainboard.options) {
      const box = screen.getByRole("checkbox", { name: formFactor });
      if (formFactor === "ATX" || formFactor === "Mini-ITX") {
        expect(box).toBeChecked();
      } else {
        expect(box).not.toBeChecked();
      }
    }
  });

  it("adds and removes form factors and submits the updated list", async () => {
    const onSubmit = vi.fn();
    render(
      <CaseMainboardSupportForm
        pending={false}
        defaultValue={[{ form_factor: "ATX" }]}
        onSubmit={onSubmit}
      />
    );

    await userEvent.click(screen.getByRole("checkbox", { name: "microATX" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "ATX" }));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith([{ form_factor: "microATX" }]));
  });

  it("shows Delete when onDelete is passed", async () => {
    const onDelete = vi.fn();
    render(
      <CaseMainboardSupportForm
        pending={false}
        defaultValue={[{ form_factor: "ATX" }]}
        onSubmit={() => {}}
        onDelete={onDelete}
      />
    );

    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(onDelete).toHaveBeenCalledOnce();
  });
});
