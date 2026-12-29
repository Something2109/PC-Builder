import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { CodeEditor } from "./CodeEditor";

describe("CodeEditor", () => {
  it("renders the value, placeholder, and rows, and reports edits", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    function Controlled() {
      const [val, setVal] = useState("a");
      return (
        <CodeEditor
          value={val}
          rows={8}
          placeholder="Write code"
          onChange={(next) => {
            onChange(next);
            setVal(next);
          }}
        />
      );
    }

    render(<Controlled />);
    const editor = screen.getByPlaceholderText("Write code");
    expect(editor).toHaveValue("a");
    expect(editor).toHaveAttribute("rows", "8");

    await user.type(editor, "b");
    expect(editor).toHaveValue("ab");
    expect(onChange).toHaveBeenLastCalledWith("ab");
  });

  it("prevents editing when readOnly is true", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<CodeEditor value="fixed" readOnly onChange={onChange} />);

    const editor = screen.getByDisplayValue("fixed");
    expect(editor).toHaveAttribute("readonly");
    await user.type(editor, "x");
    expect(editor).toHaveValue("fixed");
    expect(onChange).not.toHaveBeenCalled();
  });
});
