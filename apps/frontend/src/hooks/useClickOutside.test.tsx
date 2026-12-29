import { fireEvent, render } from "@testing-library/react";
import { useRef } from "react";
import { describe, expect, it, vi } from "vitest";

import { useClickOutside } from "./useClickOutside";

function TestBox({ onOutside }: { onOutside: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, onOutside);

  return (
    <div>
      <div ref={ref} data-testid="inside">
        <button type="button" data-testid="child">
          Inside
        </button>
      </div>
      <div data-testid="outside">Outside</div>
    </div>
  );
}

describe("useClickOutside", () => {
  it("calls callback on mousedown outside the ref element only", () => {
    const onOutside = vi.fn();
    const { getByTestId } = render(<TestBox onOutside={onOutside} />);

    fireEvent.mouseDown(getByTestId("inside"));
    fireEvent.mouseDown(getByTestId("child"));
    expect(onOutside).not.toHaveBeenCalled();

    fireEvent.mouseDown(getByTestId("outside"));
    expect(onOutside).toHaveBeenCalledTimes(1);
  });

  it("removes the listener on unmount", () => {
    const onOutside = vi.fn();
    const { unmount } = render(<TestBox onOutside={onOutside} />);

    unmount();
    fireEvent.mouseDown(document.body);

    expect(onOutside).not.toHaveBeenCalled();
  });

  it("does nothing when ref.current is null", () => {
    const onOutside = vi.fn();

    function NullRef() {
      const ref = useRef<HTMLDivElement>(null);
      useClickOutside(ref, onOutside);
      return null;
    }

    render(<NullRef />);
    fireEvent.mouseDown(document.body);

    expect(onOutside).not.toHaveBeenCalled();
  });
});
