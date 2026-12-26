import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { TopicInput } from "./TopicInput";

it("adds and removes a topic, and keeps the others", () => {
  const onChange = vi.fn();
  render(<TopicInput value={["guide", "other"]} onChange={onChange} />);

  fireEvent.click(screen.getByRole("button", { name: "introduction" }));
  expect(onChange).toHaveBeenLastCalledWith(["guide", "other", "introduction"]);

  fireEvent.click(screen.getByRole("button", { name: "guide", pressed: true }));
  expect(onChange).toHaveBeenLastCalledWith(["other"]);
});
