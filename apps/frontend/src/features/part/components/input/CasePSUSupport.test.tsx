import { FormFactor } from "@pc-builder/shared/interface";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import CasePSUSupportForm from "./CasePSUSupport";

describe("CasePSUSupportForm", () => {
  it("shows checkboxes for all PSU form factors with initial selections checked", () => {
    render(
      <CasePSUSupportForm
        pending={false}
        defaultValue={[{ psu_support: "ATX PS/2" }, { psu_support: "SFX" }]}
        onSubmit={() => {}}
      />
    );

    for (const psu of FormFactor.PSU.options) {
      const box = screen.getByRole("checkbox", { name: psu });
      if (psu === "ATX PS/2" || psu === "SFX") {
        expect(box).toBeChecked();
      } else {
        expect(box).not.toBeChecked();
      }
    }
  });

  it("adds and removes PSU form factors and submits the updated list", async () => {
    const onSubmit = vi.fn();
    render(
      <CasePSUSupportForm
        pending={false}
        defaultValue={[{ psu_support: "ATX PS/2" }]}
        onSubmit={onSubmit}
      />
    );

    await userEvent.click(screen.getByRole("checkbox", { name: "SFX-L" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "ATX PS/2" }));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith([{ psu_support: "SFX-L" }]));
  });

  it("shows Saving when pending", () => {
    render(
      <CasePSUSupportForm
        pending
        defaultValue={[{ psu_support: "ATX PS/2" }]}
        onSubmit={() => {}}
      />
    );

    expect(screen.getByText("Saving...")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save" })).not.toBeInTheDocument();
  });
});
