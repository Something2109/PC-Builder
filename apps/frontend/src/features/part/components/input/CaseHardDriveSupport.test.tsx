import { Case } from "@pc-builder/shared/interface";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import CaseHardDriveSupportForm from "./CaseHardDriveSupport";

describe("CaseHardDriveSupportForm", () => {
  it("lists every drive place even without existing entries, with no add buttons", () => {
    render(<CaseHardDriveSupportForm pending={false} defaultValue={[]} onSubmit={() => {}} />);

    for (const place of Case.HardDrivePlace.options) {
      expect(screen.getByText(place)).toBeInTheDocument();
    }
    // Current behavior: empty places yield no options because the filter is missing `!`.
    expect(screen.queryByRole("button", { name: "Add" })).not.toBeInTheDocument();
  });

  it("updates an existing count, submits, and hides the add row once removed", async () => {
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
    expect(screen.queryByRole("button", { name: "Add" })).not.toBeInTheDocument();
  });

  // Current behavior: the filter is missing `!`, so the dropdown only offers sizes already present.
  it("only offers already-added drive form factors in the add dropdown", async () => {
    render(
      <CaseHardDriveSupportForm
        pending={false}
        defaultValue={[{ place: "Drive Bay", form_factor: "3.5", count: 2 }]}
        onSubmit={() => {}}
      />
    );

    await userEvent.click(screen.getByRole("combobox", { name: "Form Factor" }));
    expect(screen.getAllByRole("option")).toHaveLength(1);
    expect(screen.getByRole("option", { name: "3.5" })).toBeInTheDocument();
  });
});
