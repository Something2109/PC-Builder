import { FrequencyUnits } from "@pc-builder/shared/Units";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MinMaxRangeInput, UnitMinMaxRangeInput } from "./RangeInput";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("MinMaxRangeInput", () => {
  it("syncs number inputs and range sliders, sorting swapped values and clamping bounds", () => {
    const onChange = vi.fn();
    const { container } = render(
      <MinMaxRangeInput
        id="price"
        name="price"
        min={10}
        max={100}
        defaultValue={[20, 80]}
        onChange={(e) => onChange(e.target.value)}
      />
    );

    const minInput = container.querySelector<HTMLInputElement>("#price-min-input")!;
    const maxInput = container.querySelector<HTMLInputElement>("#price-max-input")!;
    const minRange = container.querySelector<HTMLInputElement>("#price-min-range")!;
    const maxRange = container.querySelector<HTMLInputElement>("#price-max-range")!;

    expect(minInput).toHaveDisplayValue("20");
    expect(maxInput).toHaveDisplayValue("80");

    // Range input updates immediately
    fireEvent.change(minRange, { target: { value: "90" } });
    expect(onChange).toHaveBeenLastCalledWith([80, 90]);
    expect(minInput).toHaveDisplayValue("80");
    expect(maxInput).toHaveDisplayValue("90");

    // Number input is debounced by 500ms and clamps to min/max
    fireEvent.change(minInput, { target: { value: "5" } });
    fireEvent.change(maxInput, { target: { value: "150" } });
    expect(onChange).toHaveBeenCalledTimes(1);

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(onChange).toHaveBeenLastCalledWith([10, 100]);
    expect(minRange).toHaveValue("10");
    expect(maxRange).toHaveValue("100");
  });
});

describe("UnitMinMaxRangeInput", () => {
  it("displays values with the default unit and parses mixed units after debounce", () => {
    const onChange = vi.fn();
    const { container } = render(
      <UnitMinMaxRangeInput
        id="freq"
        name="freq"
        Unit={FrequencyUnits}
        defaultUnit="GHz"
        min={1}
        max={10}
        defaultValue={[2, 5]}
        onChange={(e) => onChange(e.target.value)}
      />
    );

    const minInput = container.querySelector<HTMLInputElement>("#freq-min-input")!;
    const maxInput = container.querySelector<HTMLInputElement>("#freq-max-input")!;
    const minRange = container.querySelector<HTMLInputElement>("#freq-min-range")!;
    const maxRange = container.querySelector<HTMLInputElement>("#freq-max-range")!;

    expect(minInput).toHaveDisplayValue("2 GHz");
    expect(maxInput).toHaveDisplayValue("5 GHz");

    fireEvent.change(minInput, { target: { value: "6000 MHz" } });
    act(() => {
      vi.advanceTimersByTime(500);
    });

    // Sorted in default unit (GHz)
    expect(onChange).toHaveBeenLastCalledWith([5, 6]);
    expect(minInput).toHaveDisplayValue("5 GHz");
    expect(maxInput).toHaveDisplayValue("6000 MHz");
    expect(minRange).toHaveValue("5");
    expect(maxRange).toHaveValue("6");
  });

  it("ignores unparseable text and updates text inputs immediately on range change", () => {
    const onChange = vi.fn();
    const { container } = render(
      <UnitMinMaxRangeInput
        id="clock"
        name="clock"
        Unit={FrequencyUnits}
        defaultUnit="GHz"
        min={1}
        max={6}
        onChange={(e) => onChange(e.target.value)}
      />
    );

    const minInput = container.querySelector<HTMLInputElement>("#clock-min-input")!;
    const maxInput = container.querySelector<HTMLInputElement>("#clock-max-input")!;
    const minRange = container.querySelector<HTMLInputElement>("#clock-min-range")!;

    fireEvent.change(minInput, { target: { value: "fast" } });
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.change(minRange, { target: { value: "3" } });
    expect(onChange).toHaveBeenLastCalledWith([3, 6]);
    expect(minInput).toHaveDisplayValue("3 GHz");
    expect(maxInput).toHaveDisplayValue("6 GHz");

    expect(screen.getByDisplayValue("3 GHz")).toBeInTheDocument();
  });
});
