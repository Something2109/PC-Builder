import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import {
  ContextMenu,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuWrapper,
} from "./ContextMenu";

describe("ContextMenu", () => {
  it("closes on outside pointerdown and Escape, but not on inside clicks or other keys", () => {
    const onClose = vi.fn();
    render(
      <div>
        <button type="button">Outside</button>
        <ContextMenu x={10} y={20} onClose={onClose}>
          <ContextMenuItem onClick={vi.fn()}>Inside action</ContextMenuItem>
          <ContextMenuSeparator />
        </ContextMenu>
      </div>
    );

    fireEvent.pointerDown(screen.getByRole("button", { name: "Inside action" }));
    fireEvent.keyDown(document, { key: "Enter" });
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.pointerDown(screen.getByRole("button", { name: "Outside" }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe("ContextMenuItem", () => {
  it("calls onClick and stops propagation unless disabled", async () => {
    const user = userEvent.setup();
    const parentClick = vi.fn();
    const itemClick = vi.fn();
    const disabledClick = vi.fn();

    render(
      <div onClick={parentClick}>
        <ContextMenuItem onClick={itemClick}>Copy</ContextMenuItem>
        <ContextMenuItem onClick={disabledClick} disabled>
          Paste
        </ContextMenuItem>
      </div>
    );

    await user.click(screen.getByRole("button", { name: "Copy" }));
    expect(itemClick).toHaveBeenCalledTimes(1);
    expect(parentClick).not.toHaveBeenCalled();

    const paste = screen.getByRole("button", { name: "Paste" });
    expect(paste).toBeDisabled();
    await user.click(paste);
    expect(disabledClick).not.toHaveBeenCalled();
  });
});

describe("ContextMenuWrapper", () => {
  it("opens on right click and closes when the menu calls onClose", async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();

    render(
      <ContextMenuWrapper
        menu={({ onClose }) => (
          <ContextMenuItem
            onClick={() => {
              onAction();
              onClose();
            }}
          >
            Delete
          </ContextMenuItem>
        )}
      >
        <div>Target area</div>
      </ContextMenuWrapper>
    );

    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();

    fireEvent.contextMenu(screen.getByText("Target area"), { clientX: 50, clientY: 60 });
    await user.click(screen.getByRole("button", { name: "Delete" }));

    expect(onAction).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
  });

  it("lets render-prop children open the menu explicitly", async () => {
    const user = userEvent.setup();

    render(
      <ContextMenuWrapper menu={() => <ContextMenuItem onClick={vi.fn()}>Edit</ContextMenuItem>}>
        {(open) => (
          <button type="button" onClick={() => open({ x: 10, y: 10 })}>
            Options
          </button>
        )}
      </ContextMenuWrapper>
    );

    await user.click(screen.getByRole("button", { name: "Options" }));
    expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
  });

  it("leaves touch context menu alone inside text inputs", () => {
    render(
      <ContextMenuWrapper menu={() => <ContextMenuItem onClick={vi.fn()}>Action</ContextMenuItem>}>
        <input aria-label="Note" />
      </ContextMenuWrapper>
    );

    const input = screen.getByLabelText("Note");
    const touchEvent = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
    Object.defineProperty(touchEvent, "pointerType", { value: "touch" });
    input.dispatchEvent(touchEvent);

    expect(screen.queryByRole("button", { name: "Action" })).not.toBeInTheDocument();
    expect(touchEvent.defaultPrevented).toBe(false);
  });
});
