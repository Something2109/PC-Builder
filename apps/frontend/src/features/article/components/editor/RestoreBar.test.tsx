import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { RestoreBar } from "./RestoreBar";

describe("RestoreBar", () => {
  const savedAt = new Date("2026-05-10T14:30:00.000Z");

  it("shows the saved time, non-outdated hint, and triggers Restore and Discard", async () => {
    const user = userEvent.setup();
    const onRestore = vi.fn();
    const onDiscard = vi.fn();

    render(
      <RestoreBar
        savedAt={savedAt}
        isOutdated={false}
        onRestore={onRestore}
        onDiscard={onDiscard}
      />
    );

    const status = screen.getByRole("status");
    expect(status).toHaveTextContent(savedAt.toLocaleString("en-GB"));
    expect(status).toHaveTextContent("Choose first: until then, what you write now is not kept.");

    await user.click(screen.getByRole("button", { name: "Restore" }));
    await user.click(screen.getByRole("button", { name: "Discard" }));
    expect(onRestore).toHaveBeenCalledTimes(1);
    expect(onDiscard).toHaveBeenCalledTimes(1);
  });

  it("warns when the article was saved again after the browser draft", () => {
    render(<RestoreBar savedAt={savedAt} isOutdated onRestore={vi.fn()} onDiscard={vi.fn()} />);

    expect(screen.getByRole("status")).toHaveTextContent(
      "The article was saved again since. If you restore and save them, they replace that version."
    );
  });
});
