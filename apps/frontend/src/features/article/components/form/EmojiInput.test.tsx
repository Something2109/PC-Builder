import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { EmojiInput } from "./EmojiInput";

describe("EmojiInput", () => {
  it("adds an icon from the picker when empty", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<EmojiInput value={undefined} onChange={onChange} />);

    await user.click(screen.getByRole("button", { name: /Add Icon/ }));
    expect(screen.getByText("Select Emoji")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remove Icon" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "🚀" }));
    expect(onChange).toHaveBeenCalledExactlyOnceWith("🚀");
    expect(screen.queryByText("Select Emoji")).not.toBeInTheDocument();
  });

  it("changes, closes, or removes an existing icon", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<EmojiInput value="💻" onChange={onChange} />);

    const trigger = screen.getByTitle("Change icon");
    expect(trigger).toHaveTextContent("💻");

    await user.click(trigger);
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByText("Select Emoji")).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();

    await user.click(trigger);
    await user.click(screen.getByRole("button", { name: "Remove Icon" }));
    expect(onChange).toHaveBeenCalledExactlyOnceWith(undefined);
    expect(screen.queryByText("Select Emoji")).not.toBeInTheDocument();
  });
});
