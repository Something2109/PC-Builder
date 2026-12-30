import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import { TopicInput } from "./TopicInput";

it("adds and removes a topic from the fixed list, and keeps the others", async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(<TopicInput value={["guide", "other"]} onChange={onChange} />);

  const box = screen.getByRole("combobox", { name: "Topic" });
  await user.click(box);

  await user.click(screen.getByRole("option", { name: "introduction" }));
  expect(onChange).toHaveBeenLastCalledWith(["guide", "other", "introduction"]);

  await user.click(screen.getByRole("option", { name: "guide", selected: true }));
  expect(onChange).toHaveBeenLastCalledWith(["other"]);
});

it("does not allow creating custom topics", async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(<TopicInput value={[]} onChange={onChange} />);

  await user.type(screen.getByRole("combobox", { name: "Topic" }), "custom{Enter}");
  expect(onChange).not.toHaveBeenCalled();
  expect(screen.queryByRole("option", { name: /custom/ })).toBeNull();
});
