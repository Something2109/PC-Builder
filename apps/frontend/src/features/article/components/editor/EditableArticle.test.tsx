import { Article, ArticleStatus, ContentName } from "@pc-builder/shared/article";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { EditableArticle } from "./EditableArticle";

const back = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ back }) }));
vi.mock("@/lib/axios", () => ({ default: { get: vi.fn(async () => ({ data: [] })) } }));

vi.mock("@/features/auth/hooks/useAuth", () => ({ useAuth: () => ({ id: "u1" }) }));

const article: Article = {
  ...{ id: "67ace10589ccd1654816748e", slug: "a-guide", title: "A guide", standfirst: "First" },
  ...{ author: "admin", topic: ["guide"], part: ["ram", "psu"], tag: [], views: 0, content: [] },
  ...{ status: ArticleStatus.Published, createdAt: new Date() },
};

beforeEach(() => localStorage.clear());

function draw(values: Partial<Article> = {}) {
  const onSubmit = vi.fn(async () => {});
  render(
    <QueryClientProvider client={new QueryClient()}>
      <EditableArticle article={{ ...article, ...values }} onSubmit={onSubmit} isSaving={false} />
    </QueryClientProvider>
  );
  return onSubmit;
}

const save = () =>
  act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Update" }));
  });

it.each([
  ["typed", "A guide", "ab"],
  ["never written", "", null],
])("tells that the title is too short when it was %s", async (_, title, typed) => {
  const onSubmit = draw({ title });
  const input = screen.getByPlaceholderText("Untitled Article");
  if (typed) fireEvent.change(input, { target: { value: typed } });

  await save();

  expect(onSubmit).not.toHaveBeenCalled();
  expect(screen.getByText("Title must be at least 3 characters")).toBeInTheDocument();
  expect(input).toHaveFocus();

  fireEvent.change(input, { target: { value: "Long enough" } });
  await save();
  await waitFor(() =>
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ title: "Long enough" }))
  );
});

it("adds and removes a product, and keeps the others", async () => {
  const onSubmit = draw();
  const products = screen.getByRole("group", { name: "Part Category" });
  const button = (name: RegExp) =>
    [...products.querySelectorAll("button")].find((element) => name.test(element.textContent!))!;

  fireEvent.click(button(/^CPU$/));
  fireEvent.click(button(/^RAM$/));
  await save();

  await waitFor(() =>
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ part: ["psu", "cpu"] }))
  );
});

it("adds a normalized tag on Enter without submitting the article", async () => {
  const user = userEvent.setup();
  const onSubmit = draw();

  await user.type(screen.getByRole("combobox", { name: "Tag" }), "  RAM   DDR5  {Enter}");
  expect(onSubmit).not.toHaveBeenCalled();

  await save();
  await waitFor(() =>
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ tag: ["ram ddr5"] }))
  );
});

describe("leaving the editor", () => {
  /** Whether the browser is asked to warn before the page is closed */
  const warns = () => !window.dispatchEvent(new Event("beforeunload", { cancelable: true }));
  const cancel = () => fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

  beforeEach(() => back.mockClear());

  it("asks nothing when nothing was changed", () => {
    const confirm = vi.spyOn(window, "confirm");
    draw();

    expect(warns()).toBe(false);
    cancel();

    expect(confirm).not.toHaveBeenCalled();
    expect(back).toHaveBeenCalled();
  });

  it.each([
    ["the title", "Untitled Article"],
    ["a block", "Write something..."],
  ])("asks before it loses the changes of %s", (_, placeholder) => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    draw({ content: [{ id: "a", type: ContentName.Paragraph, content: "text" }] });
    fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value: "Changed" } });

    expect(warns()).toBe(true);
    cancel();
    expect(back).not.toHaveBeenCalled();

    // A link of the page, such as those of the header
    const link = document.body.appendChild(document.createElement("a"));
    link.href = "/part";
    expect(fireEvent.click(link)).toBe(false);
    link.remove();

    confirm.mockReturnValue(true);
    cancel();
    expect(back).toHaveBeenCalled();
  });
});
