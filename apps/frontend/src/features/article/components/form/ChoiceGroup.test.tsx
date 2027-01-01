import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ChoiceGroup } from "./ChoiceGroup";

const options = [
  { value: "cpu", label: "CPU" },
  { value: "gpu", label: "GPU" },
];

describe("ChoiceGroup", () => {
  it("renders a labelled group of toggle buttons and updates the selection", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <ChoiceGroup label="Part Category" options={options} value={["cpu"]} onChange={onChange} />
    );

    expect(screen.getByRole("group", { name: "Part Category" })).toBeInTheDocument();
    const cpu = screen.getByRole("button", { name: "CPU" });
    const gpu = screen.getByRole("button", { name: "GPU" });

    expect(cpu).toHaveAttribute("aria-pressed", "true");
    expect(gpu).toHaveAttribute("aria-pressed", "false");

    await user.click(gpu);
    expect(onChange).toHaveBeenLastCalledWith(["cpu", "gpu"]);

    await user.click(cpu);
    expect(onChange).toHaveBeenLastCalledWith([]);
  });
});
