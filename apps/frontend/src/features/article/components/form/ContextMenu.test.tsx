import { ContentName } from "@pc-builder/shared/article";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ArticleContextMenu } from "./ContextMenu";

describe("ArticleContextMenu", () => {
  it("inserts below and inside, moves, deletes, and closes the menu", async () => {
    const user = userEvent.setup();
    const onInsertBelow = vi.fn();
    const onInsertInside = vi.fn();
    const onMoveUp = vi.fn();
    const onMoveDown = vi.fn();
    const onDelete = vi.fn();
    const onClose = vi.fn();

    render(
      <ArticleContextMenu
        isFirst={false}
        isLast={false}
        onInsertBelow={onInsertBelow}
        onInsertInside={onInsertInside}
        onMoveUp={onMoveUp}
        onMoveDown={onMoveDown}
        onDelete={onDelete}
        onClose={onClose}
      />
    );

    const addInside = screen.getByRole("group", { name: "Add Inside" });
    await user.click(within(addInside).getByRole("button", { name: /Paragraph/ }));
    expect(onInsertInside).toHaveBeenCalledWith(ContentName.Paragraph);

    const addBelow = screen.getByRole("group", { name: "Add Below" });
    await user.click(within(addBelow).getByRole("button", { name: /Image Block/ }));
    expect(onInsertBelow).toHaveBeenCalledWith(ContentName.Image);

    await user.click(screen.getByRole("button", { name: /Move Up/ }));
    await user.click(screen.getByRole("button", { name: /Move Down/ }));
    await user.click(screen.getByRole("button", { name: /Delete Block/ }));

    expect(onMoveUp).toHaveBeenCalledTimes(1);
    expect(onMoveDown).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(5);
  });

  it("hides Add Inside when omitted and disables move buttons at the ends", () => {
    render(
      <ArticleContextMenu
        isFirst
        isLast
        onInsertBelow={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
        onDelete={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(screen.queryByRole("group", { name: "Add Inside" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Move Up/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Move Down/ })).toBeDisabled();
  });
});
