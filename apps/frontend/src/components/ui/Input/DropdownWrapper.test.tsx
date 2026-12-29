import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import DropdownWrapper from "./DropdownWrapper";

describe("DropdownWrapper", () => {
  it("renders the label and trigger, and hides panel content when closed", () => {
    render(
      <DropdownWrapper
        label="Socket"
        labelHtmlFor="socket-input"
        isOpen={false}
        onClose={vi.fn()}
        trigger={<input id="socket-input" />}
      >
        <div>AM5</div>
      </DropdownWrapper>
    );

    expect(screen.getByLabelText("Socket")).toBeInTheDocument();
    expect(screen.queryByText("AM5")).not.toBeInTheDocument();
  });

  it("renders open panel content in a portal and closes only on outside mousedown", async () => {
    const onClose = vi.fn();

    render(
      <div>
        <button type="button">Outside</button>
        <DropdownWrapper isOpen onClose={onClose} trigger={<button type="button">Trigger</button>}>
          <button type="button">Option A</button>
        </DropdownWrapper>
      </div>
    );

    const option = await screen.findByRole("button", { name: "Option A" });

    fireEvent.mouseDown(screen.getByRole("button", { name: "Trigger" }));
    fireEvent.mouseDown(option);
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.mouseDown(screen.getByRole("button", { name: "Outside" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
