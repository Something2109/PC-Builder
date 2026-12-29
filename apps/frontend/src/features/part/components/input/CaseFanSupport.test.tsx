import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import CaseFanSupportForm from "./CaseFanSupport";

describe("CaseFanSupportForm", () => {
  it("renders no rows or add controls when defaultValue is empty", () => {
    render(<CaseFanSupportForm pending={false} defaultValue={[]} onSubmit={() => {}} />);

    expect(screen.getByText("Case Side")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add" })).not.toBeInTheDocument();
    expect(screen.queryByText("Front")).not.toBeInTheDocument();
  });

  it("updates an existing count, removes a row, and submits", async () => {
    const onSubmit = vi.fn();
    render(
      <CaseFanSupportForm
        pending={false}
        defaultValue={[
          { case_side: "Front", form_factor: "120", count: 3 },
          { case_side: "Front", form_factor: "140", count: 2 },
        ]}
        onSubmit={onSubmit}
      />
    );

    const countInput = screen.getByDisplayValue("3");
    await userEvent.clear(countInput);
    await userEvent.type(countInput, "4");
    await userEvent.click(screen.getAllByRole("button", { name: "x" })[1]);

    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith([{ case_side: "Front", form_factor: "120", count: 4 }])
    );
  });

  // Current behavior: the filter is missing `!`, so the dropdown only offers sizes already present.
  it("only offers already-added fan form factors in the add dropdown", async () => {
    render(
      <CaseFanSupportForm
        pending={false}
        defaultValue={[{ case_side: "Front", form_factor: "120", count: 3 }]}
        onSubmit={() => {}}
      />
    );

    await userEvent.click(screen.getByRole("combobox", { name: "Form Factor" }));
    expect(screen.getAllByRole("option")).toHaveLength(1);
    expect(screen.getByRole("option", { name: "120" })).toBeInTheDocument();
  });
});
