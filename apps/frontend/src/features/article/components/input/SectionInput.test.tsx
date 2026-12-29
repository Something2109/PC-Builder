import { ContentName } from "@pc-builder/shared/article";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SectionInput } from "./SectionInput";

describe("SectionInput", () => {
  it("displays the section title and reports edits", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <SectionInput item={{ type: ContentName.Section, title: "Memory" }} onChange={onChange} />
    );

    const textarea = screen.getByPlaceholderText("Heading Section title...");
    expect(textarea).toHaveValue("Memory");

    await user.type(textarea, "!");
    expect(onChange).toHaveBeenLastCalledWith({ title: "Memory!" });
  });
});
