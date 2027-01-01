import { Case } from "@pc-builder/shared/interface";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import CaseHardDriveSupportForm from "./CaseHardDriveSupport";

describe("CaseHardDriveSupportForm", () => {
  it("offers to add to every drive place, even without entries", () => {
    render(<CaseHardDriveSupportForm pending={false} defaultValue={[]} onSubmit={() => {}} />);

    for (const place of Case.HardDrivePlace.options) {
      expect(screen.getByText(place)).toBeInTheDocument();
    }
    expect(screen.getAllByRole("button", { name: "Add" })).toHaveLength(
      Case.HardDrivePlace.options.length
    );
  });

  it("updates an existing count, submits, and keeps the add row once removed", async () => {
    const onSubmit = vi.fn();
    render(
      <CaseHardDriveSupportForm
        pending={false}
        defaultValue={[{ place: "Drive Bay", form_factor: "3.5", count: 2 }]}
        onSubmit={onSubmit}
      />
    );

    const countInput = screen.getByDisplayValue("2");
    await userEvent.clear(countInput);
    await userEvent.type(countInput, "4");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith([{ place: "Drive Bay", form_factor: "3.5", count: 4 }])
    );

    await userEvent.click(screen.getByRole("button", { name: "x" }));
    expect(screen.getAllByRole("button", { name: "Add" })).toHaveLength(
      Case.HardDrivePlace.options.length
    );
  });

  it("adds a size which the place does not have yet", async () => {
    const onSubmit = vi.fn();
    render(
      <CaseHardDriveSupportForm
        pending={false}
        defaultValue={[{ place: "Drive Bay", form_factor: "3.5", count: 2 }]}
        onSubmit={onSubmit}
      />
    );

    // Every place has its own add row, in the order of the places
    const drive = Case.HardDrivePlace.options.indexOf("Drive Bay");
    await userEvent.click(screen.getAllByRole("combobox", { name: "Form Factor" })[drive]);
    expect(screen.queryByRole("option", { name: "3.5" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("option", { name: "2.5" }));
    await userEvent.click(screen.getAllByRole("button", { name: "Add" })[drive]);
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith([
        { place: "Drive Bay", form_factor: "3.5", count: 2 },
        { place: "Drive Bay", form_factor: "2.5", count: 0 },
      ])
    );
  });
});
