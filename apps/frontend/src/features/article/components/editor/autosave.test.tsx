import { Article, ArticleStatus, ContentName } from "@pc-builder/shared/article";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { loadLocalDraft, storeLocalDraft } from "../../utils/localDraft";
import { EditableArticle } from "./EditableArticle";

vi.mock("next/navigation", () => ({ useRouter: () => ({ back: vi.fn() }) }));
vi.mock("@/features/auth/hooks/useAuth", () => ({ useAuth: () => ({ id: "u1" }) }));

const updatedAt = new Date("2026-05-19T10:00:00Z");
const article: Article = {
  ...{ id: "a1", slug: "a-guide", title: "A guide", standfirst: "First", author: "admin" },
  ...{
    topic: [],
    part: [],
    tag: [],
    views: 0,
    status: ArticleStatus.Draft,
    createdAt: updatedAt,
    updatedAt,
  },
  content: [{ id: "p", type: ContentName.Paragraph, content: "text" }],
};

function draw(props: Partial<Parameters<typeof EditableArticle>[0]> = {}) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <EditableArticle article={article} onSubmit={async () => {}} isSaving={false} {...props} />
    </QueryClientProvider>
  );
}

const title = () => screen.getByPlaceholderText<HTMLTextAreaElement>("Untitled Article");
const block = () => screen.getByPlaceholderText<HTMLTextAreaElement>("Write something...");
const type = (element: HTMLElement, value: string) =>
  fireEvent.change(element, { target: { value } });
const wait = () => act(() => vi.advanceTimersByTime(3000));
const click = (name: string) =>
  act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });
const kept = () => loadLocalDraft("u1", "a1");
const keep = (values = {}) =>
  storeLocalDraft("u1", "a1", {
    info: { title: "From before", standfirst: "First", topic: [], part: [], tag: [] },
    content: [{ id: "p", type: ContentName.Paragraph, content: "older text" }],
    savedAt: new Date(),
    updatedAt,
    ...values,
  });

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());

it("keeps the changes in the browser, and nothing when there are none", () => {
  draw();
  wait();
  expect(kept()).toBeNull();

  type(title(), "Changed");
  type(block(), "new text");
  wait();
  expect(kept()).toMatchObject({ info: { title: "Changed" }, content: [{ content: "new text" }] });

  type(title(), "A guide");
  type(block(), "text");
  wait();
  expect(kept()).toBeNull();
});

it("keeps the last changes when the editor is left at once", () => {
  const { unmount } = draw();
  type(title(), "Changed");
  unmount();
  expect(kept()).toMatchObject({ info: { title: "Changed" } });
});

it("offers what was kept, and does not lose it before the answer", async () => {
  keep();
  draw();
  expect(title()).toHaveValue("A guide");
  type(title(), "Something else");
  wait();
  expect(kept()).toMatchObject({ info: { title: "From before" } });

  await click("Restore");
  expect(title()).toHaveValue("From before");
  expect(block()).toHaveValue("older text");
  expect(screen.queryByRole("button", { name: "Restore" })).toBeNull();
  // Restored is not saved
  expect(window.dispatchEvent(new Event("beforeunload", { cancelable: true }))).toBe(false);
});

it("offers it after the page of the server, without a difference between them", () => {
  keep();
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const page = (
    <QueryClientProvider client={new QueryClient()}>
      <EditableArticle article={article} onSubmit={async () => {}} isSaving={false} />
    </QueryClientProvider>
  );
  const container = document.body.appendChild(document.createElement("div"));
  container.innerHTML = renderToString(page);
  expect(container).not.toHaveTextContent("unsaved changes");

  render(page, { container, hydrate: true });
  expect(container).toHaveTextContent("unsaved changes");
  expect(error).not.toHaveBeenCalled();
  error.mockRestore();
});

it("forgets what was kept when it is discarded", async () => {
  keep();
  draw();
  await click("Discard");
  expect(kept()).toBeNull();
  expect(title()).toHaveValue("A guide");
});

it("warns when the article was saved again since", () => {
  keep({ updatedAt: new Date("2026-05-01T10:00:00Z") });
  draw();
  expect(screen.getByText(/saved again since/)).toBeInTheDocument();
});

it("forgets the changes once they are saved, not when saving fails", async () => {
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  const { unmount } = draw({ onSubmit });
  type(title(), "Changed");
  wait();
  await click("Save Draft");
  expect(onSubmit).toHaveBeenCalled();
  expect(kept()).toBeNull();
  unmount();
  expect(kept()).toBeNull();
});

it("keeps the changes when saving fails", async () => {
  const onSubmit = vi.fn(() => Promise.reject(new Error("409")));
  const { unmount } = draw({ onSubmit });
  type(title(), "Changed");
  await click("Save Draft");
  expect(onSubmit).toHaveBeenCalled();
  unmount();
  expect(kept()).toMatchObject({ info: { title: "Changed" } });
});

it("forgets the changes of a deleted article", async () => {
  const onDelete = vi.fn().mockResolvedValue(false);
  const { unmount } = draw({ onDelete });
  type(title(), "Changed");
  wait();
  await click("Delete");
  expect(kept()).not.toBeNull();

  onDelete.mockResolvedValue(true);
  await click("Delete");
  unmount();
  expect(kept()).toBeNull();
});
