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

  it("adds a size which the side does not have yet", async () => {
    const onSubmit = vi.fn();
    render(
      <CaseFanSupportForm
        pending={false}
        defaultValue={[{ case_side: "Front", form_factor: "120", count: 3 }]}
        onSubmit={onSubmit}
      />
    );

    // The places without an entry come after the first one
    await userEvent.click(screen.getAllByRole("combobox", { name: "Form Factor" })[0]);
    expect(screen.queryByRole("option", { name: "120" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("option", { name: "140" }));
    await userEvent.click(screen.getAllByRole("button", { name: "Add" })[0]);
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith([
        { case_side: "Front", form_factor: "120", count: 3 },
        { case_side: "Front", form_factor: "140", count: 0 },
      ])
    );
  });
});
