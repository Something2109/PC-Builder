import { Case } from "@pc-builder/shared/interface";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import CaseFanSupportForm from "./CaseFanSupport";

describe("CaseFanSupportForm", () => {
  it("shows every case side with an add control when empty", async () => {
    const onSubmit = vi.fn();
    render(<CaseFanSupportForm pending={false} defaultValue={[]} onSubmit={onSubmit} />);

    expect(screen.getByRole("cell", { name: "Case Side" })).toBeInTheDocument();
    for (const side of Case.Side.options) {
      expect(screen.getByRole("cell", { name: side })).toBeInTheDocument();
    }
    expect(screen.getAllByRole("combobox", { name: "Form Factor" })).toHaveLength(
      Case.Side.options.length
    );
    expect(screen.getAllByRole("button", { name: "Add" })).toHaveLength(Case.Side.options.length);

    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith([]));
  });

  it("adds a fan to a side that has none and submits only added rows", async () => {
    const onSubmit = vi.fn();
    render(<CaseFanSupportForm pending={false} defaultValue={[]} onSubmit={onSubmit} />);

    const rear = Case.Side.options.indexOf("Rear");
    await userEvent.click(screen.getAllByRole("combobox", { name: "Form Factor" })[rear]);
    await userEvent.click(screen.getByRole("option", { name: "120" }));
    await userEvent.click(screen.getAllByRole("button", { name: "Add" })[rear]);

    expect(screen.getByRole("cell", { name: "120" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith([{ case_side: "Rear", form_factor: "120", count: 0 }])
    );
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

  it("keeps a side and its add row after removing its last fan", async () => {
    const onSubmit = vi.fn();
    render(
      <CaseFanSupportForm
        pending={false}
        defaultValue={[{ case_side: "Front", form_factor: "120", count: 3 }]}
        onSubmit={onSubmit}
      />
    );

    await userEvent.click(screen.getByRole("button", { name: "x" }));

    expect(screen.getByRole("cell", { name: "Front" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Add" })).toHaveLength(Case.Side.options.length);

    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith([]));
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

    // Every side has its own add row, in the order of Case.Side.options
    const front = Case.Side.options.indexOf("Front");
    await userEvent.click(screen.getAllByRole("combobox", { name: "Form Factor" })[front]);
    expect(screen.queryByRole("option", { name: "120" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("option", { name: "140" }));
    await userEvent.click(screen.getAllByRole("button", { name: "Add" })[front]);
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith([
        { case_side: "Front", form_factor: "120", count: 3 },
        { case_side: "Front", form_factor: "140", count: 0 },
      ])
    );
  });
});
