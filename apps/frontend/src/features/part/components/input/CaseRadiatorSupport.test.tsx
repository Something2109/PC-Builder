import { Case, FormFactor } from "@pc-builder/shared/interface";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import CaseRadiatorSupport from "./CaseRadiatorSupport";

describe("CaseRadiatorSupport", () => {
  it("renders a row for each case side with pre-selected radiator sizes checked", () => {
    render(
      <CaseRadiatorSupport
        pending={false}
        defaultValue={[
          { case_side: "Top", form_factor: "240" },
          { case_side: "Top", form_factor: "360" },
          { case_side: "Front", form_factor: "280" },
        ]}
        onSubmit={vi.fn()}
      />
    );

    for (const side of Case.Side.options) {
      expect(screen.getByRole("cell", { name: side })).toBeInTheDocument();
    }

    const topRow = screen.getByRole("cell", { name: "Top" }).closest("tr")!;
    expect(within(topRow).getByRole("checkbox", { name: "240" })).toBeChecked();
    expect(within(topRow).getByRole("checkbox", { name: "360" })).toBeChecked();
    expect(within(topRow).getByRole("checkbox", { name: "120" })).not.toBeChecked();

    const frontRow = screen.getByRole("cell", { name: "Front" }).closest("tr")!;
    expect(within(frontRow).getByRole("checkbox", { name: "280" })).toBeChecked();
    expect(within(frontRow).getAllByRole("checkbox")).toHaveLength(
      FormFactor.Radiator.options.length
    );
  });

  it("toggles radiator support checkboxes and submits the updated list", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <CaseRadiatorSupport
        pending={false}
        defaultValue={[{ case_side: "Top", form_factor: "240" }]}
        onSubmit={onSubmit}
      />
    );

    const topRow = screen.getByRole("cell", { name: "Top" }).closest("tr")!;
    const rearRow = screen.getByRole("cell", { name: "Rear" }).closest("tr")!;

    await user.click(within(topRow).getByRole("checkbox", { name: "240" }));
    await user.click(within(rearRow).getByRole("checkbox", { name: "120" }));

    expect(within(topRow).getByRole("checkbox", { name: "240" })).not.toBeChecked();
    expect(within(rearRow).getByRole("checkbox", { name: "120" })).toBeChecked();

    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith([{ case_side: "Rear", form_factor: "120" }])
    );
  });

  it("supports deleting and shows saving state when pending", async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn();

    const { rerender } = render(
      <CaseRadiatorSupport
        pending={false}
        defaultValue={[]}
        onSubmit={vi.fn()}
        onDelete={onDelete}
      />
    );

    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(onDelete).toHaveBeenCalledOnce();

    rerender(
      <CaseRadiatorSupport pending defaultValue={[]} onSubmit={vi.fn()} onDelete={onDelete} />
    );
    expect(screen.getByText("Saving...")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save" })).not.toBeInTheDocument();
  });
});
