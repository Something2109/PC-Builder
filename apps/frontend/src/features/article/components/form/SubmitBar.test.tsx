import { ArticleStatus } from "@pc-builder/shared/article";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SubmitBar } from "./SubmitBar";

vi.mock("next/navigation", () => ({ useRouter: () => ({ back: vi.fn() }) }));

describe("SubmitBar", () => {
  it.each([
    ["a new article", undefined, "Save Draft", "Publish"],
    ["a draft", ArticleStatus.Draft, "Save Draft", "Publish"],
    ["a published article", ArticleStatus.Published, "Move to Drafts", "Update"],
  ])("says what the buttons do to %s", (_, status, draft, publish) => {
    const onSubmit = vi.fn();
    render(<SubmitBar title="Title" status={status} isSaving={false} onSubmit={onSubmit} />);

    fireEvent.click(screen.getByRole("button", { name: draft }));
    expect(onSubmit).toHaveBeenLastCalledWith(ArticleStatus.Draft);

    fireEvent.click(screen.getByRole("button", { name: publish }));
    expect(onSubmit).toHaveBeenLastCalledWith(ArticleStatus.Published);
  });
});
