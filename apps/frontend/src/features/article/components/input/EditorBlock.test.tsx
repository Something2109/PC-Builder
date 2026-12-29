import { Content, ContentName, isContainer } from "@pc-builder/shared/article";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useMemo } from "react";
import { describe, expect, it, vi } from "vitest";

import { useGenericTree } from "@/hooks/useGenericTree";
import { GenericItemTreeStore } from "@/utils/tree";

import { ArticleTreeItemData, mapContentToTreeNodes } from "../../utils/articleTreeMapper";
import { EditorBlock } from "./EditorBlock";

function Harness({
  content,
  onOpenMenu = vi.fn(),
  onFill = vi.fn(),
}: {
  content: Content[];
  onOpenMenu?: (at: { x: number; y: number }) => void;
  onFill?: () => void;
}) {
  const store = useMemo(
    () => new GenericItemTreeStore<ArticleTreeItemData>(mapContentToTreeNodes(content)),
    [content]
  );
  const tree = useGenericTree(store, {
    isItemFolder: (node) => node.item !== undefined && isContainer(node.item.type),
    initialExpandedItems: () =>
      content.filter((block) => isContainer(block.type)).map((block) => block.id),
  });

  return (
    <div {...tree.getContainerProps()}>
      {tree.getItems().map((node) => (
        <EditorBlock
          key={node.getId()}
          node={node}
          store={store}
          onOpenMenu={onOpenMenu}
          onFill={onFill}
        />
      ))}
    </div>
  );
}

describe("EditorBlock", () => {
  it("renders a paragraph block and opens its menu from the handle button", async () => {
    const user = userEvent.setup();
    const onOpenMenu = vi.fn();

    render(
      <Harness
        content={[{ id: "p1", type: ContentName.Paragraph, content: "Hello" }]}
        onOpenMenu={onOpenMenu}
      />
    );

    const textarea = screen.getByPlaceholderText("Write something...");
    expect(textarea).toHaveValue("Hello");

    await user.type(textarea, " world");
    expect(textarea).toHaveValue("Hello world");

    await user.click(screen.getByRole("button", { name: "Move or change" }));
    expect(onOpenMenu).toHaveBeenCalledTimes(1);
  });

  it("collapses and expands a section folder showing its child block", async () => {
    const user = userEvent.setup();

    render(
      <Harness
        content={[
          {
            id: "s1",
            type: ContentName.Section,
            title: "Cooling",
            content: [{ id: "p2", type: ContentName.Paragraph, content: "Use good paste." }],
          },
        ]}
      />
    );

    expect(screen.getByDisplayValue("Cooling")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Use good paste.")).toBeInTheDocument();

    await user.click(screen.getByTitle("Collapse"));
    expect(screen.queryByDisplayValue("Use good paste.")).not.toBeInTheDocument();

    await user.click(screen.getByTitle("Expand"));
    expect(screen.getByDisplayValue("Use good paste.")).toBeInTheDocument();
  });

  it("shows a Write here button inside an empty expanded section and calls onFill", async () => {
    const user = userEvent.setup();
    const onFill = vi.fn();

    render(
      <Harness
        content={[{ id: "s2", type: ContentName.Section, title: "Empty", content: [] }]}
        onFill={onFill}
      />
    );

    await user.click(screen.getByRole("button", { name: "Write here" }));
    expect(onFill).toHaveBeenCalledTimes(1);
  });
});
