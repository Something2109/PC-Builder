import { FrequencyUnits } from "@pc-builder/shared/Units";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { Input, NumberInput, SuffixInput, UnitInput } from "./Input";
import { AutoGrowingTextArea } from "./TextArea";

type Value = number | null | undefined;
type ControlProps = { value: Value; onChange: (value: number | null) => void };

/** An input with its value in a state, and a button which changes it from the outside. */
function draw(
  initial: Value,
  Control: React.ComponentType<ControlProps>,
  role: "spinbutton" | "textbox"
) {
  const onChange = vi.fn();
  function Form() {
    const [value, setValue] = useState<Value>(initial);
    return (
      <>
        <Control
          value={value}
          onChange={(next) => {
            onChange(next);
            setValue(next);
          }}
        />
        <button onClick={() => setValue(7)}>seven</button>
      </>
    );
  }
  render(<Form />);
  // The newest one: a test can draw more than one
  return { input: screen.getAllByRole<HTMLInputElement>(role).at(-1)!, onChange };
}

it("gives an empty text as it is", () => {
  const onChange = vi.fn();
  render(
    <>
      <Input value="a" onChange={(e) => onChange(e.target.value)} />
      <AutoGrowingTextArea value="b" onChange={(e) => onChange(e.target.value)} />
    </>
  );
  fireEvent.change(screen.getByDisplayValue("a"), { target: { value: "" } });
  fireEvent.change(screen.getByDisplayValue("b"), { target: { value: "" } });

  expect(onChange.mock.calls).toEqual([[""], [""]]);
});

describe.each([
  ["NumberInput", (props: ControlProps) => <NumberInput {...props} />],
  ["SuffixInput", (props: ControlProps) => <SuffixInput suffix="W" {...props} />],
])("%s", (_, Control) => {
  it("can be emptied and written again", async () => {
    const { input, onChange } = draw(12, Control, "spinbutton");
    await userEvent.clear(input);
    expect(input).toHaveDisplayValue("");
    expect(onChange).toHaveBeenLastCalledWith(null);

    await userEvent.type(input, "3.5");
    expect(input).toHaveDisplayValue("3.5");
    expect(onChange).toHaveBeenLastCalledWith(3.5);
  });

  it("shows a value which is changed from the outside", async () => {
    const { input } = draw(12, Control, "spinbutton");
    await userEvent.type(input, "5");
    await userEvent.click(screen.getByText("seven"));
    expect(input).toHaveDisplayValue("7");
  });
});

describe("UnitInput", () => {
  const Control = (props: ControlProps) => (
    <UnitInput Unit={FrequencyUnits} defaultUnit="GHz" {...props} />
  );

  it("shows the value with its unit, or nothing", () => {
    expect(draw(3.5, Control, "textbox").input).toHaveDisplayValue("3.5 GHz");
    expect(draw(null, Control, "textbox").input).toHaveDisplayValue("");
  });

  it("lets a value be typed with another unit, or without one", async () => {
    const { input, onChange } = draw(1, Control, "textbox");
    await userEvent.clear(input);
    expect(onChange).toHaveBeenLastCalledWith(null);

    await userEvent.type(input, "3500 MHz");
    expect(input).toHaveDisplayValue("3500 MHz");
    expect(onChange).toHaveBeenLastCalledWith(3.5);

    await userEvent.clear(input);
    await userEvent.type(input, "4.2");
    expect(onChange).toHaveBeenLastCalledWith(4.2);
    fireEvent.blur(input);
    expect(input).toHaveDisplayValue("4.2 GHz");
  });

  it("goes back to the value when the text is not one", async () => {
    const { input, onChange } = draw(2, Control, "textbox");
    fireEvent.change(input, { target: { value: "fast" } });
    expect(input).toHaveDisplayValue("fast");
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.blur(input);
    expect(input).toHaveDisplayValue("2 GHz");
  });

  it("shows a value which is changed from the outside", async () => {
    const { input } = draw(1, Control, "textbox");
    await userEvent.type(input, "x");
    await userEvent.click(screen.getByText("seven"));
    expect(input).toHaveDisplayValue("7 GHz");
  });
});
