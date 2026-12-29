import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import JsonInputEditor from "./JsonInputEditor";

describe("JsonInputEditor", () => {
  it("formats the initial value and emits parsed objects on valid edits", () => {
    const onChange = vi.fn();
    const onError = vi.fn();
    render(<JsonInputEditor value={{ Brand: "ASUS" }} onChange={onChange} onError={onError} />);

    const editor = screen.getByPlaceholderText("Paste raw spec JSON here...");
    expect(editor).toHaveValue(JSON.stringify({ Brand: "ASUS" }, null, 2));

    fireEvent.change(editor, { target: { value: '{"Brand":"MSI"}' } });
    expect(onChange).toHaveBeenLastCalledWith({ Brand: "MSI" });
    expect(onError).toHaveBeenLastCalledWith(null);

    fireEvent.change(editor, { target: { value: "   " } });
    expect(onChange).toHaveBeenLastCalledWith({});
    expect(onError).toHaveBeenLastCalledWith(null);
  });

  it("reports a parse warning without calling onChange for invalid JSON", () => {
    const onChange = vi.fn();
    const onError = vi.fn();
    render(<JsonInputEditor value={{ Brand: "ASUS" }} onChange={onChange} onError={onError} />);

    const editor = screen.getByPlaceholderText("Paste raw spec JSON here...");
    fireEvent.change(editor, { target: { value: "{oops" } });

    expect(onChange).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledWith(expect.stringContaining("JSON Parse Warning:"));
  });

  it("resyncs text when value changes from outside", () => {
    const { rerender } = render(
      <JsonInputEditor value={{ Brand: "ASUS" }} onChange={vi.fn()} onError={vi.fn()} />
    );

    const editor = screen.getByPlaceholderText("Paste raw spec JSON here...");
    fireEvent.change(editor, { target: { value: "{broken" } });

    rerender(
      <JsonInputEditor value={{ Brand: "Gigabyte" }} onChange={vi.fn()} onError={vi.fn()} />
    );
    expect(editor).toHaveValue(JSON.stringify({ Brand: "Gigabyte" }, null, 2));
  });
});
