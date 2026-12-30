import { Article, ArticleStatus } from "@pc-builder/shared/article";
import { Product } from "@pc-builder/shared/part";
import { Roles } from "@pc-builder/shared/user";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AuthContext } from "@/features/auth/components/provider/AuthContext";

import { NewArticleClient } from "./NewArticleClient";

const get = vi.hoisted(() => vi.fn(async () => ({ data: [] })));
const post = vi.hoisted(() => vi.fn());
const push = vi.hoisted(() => vi.fn());
const refresh = vi.hoisted(() => vi.fn());
const back = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({
  default: { get, post },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, refresh, back }),
}));

const defaultArticle: Article = {
  id: "",
  slug: "new-article",
  title: "",
  standfirst: "",
  topic: [],
  part: [],
  tag: [],
  status: ArticleStatus.Draft,
  content: [],
  author: "Alice",
  createdAt: new Date("2026-05-01T00:00:00.000Z"),
  views: 0,
};

function renderNew(article: Article = defaultArticle) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <AuthContext.Provider
        value={{
          user: { id: "user-1", username: "editor_one", role: Roles.ADMIN },
          setUser: vi.fn(),
          refresh: vi.fn(),
          loading: false,
        }}
      >
        <NewArticleClient defaultArticle={article} />
      </AuthContext.Provider>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  localStorage.clear();
  post.mockReset();
  push.mockReset();
  refresh.mockReset();
  back.mockReset();
});

describe("NewArticleClient", () => {
  it("posts a new article with the first selected topic and part in the query string", async () => {
    const user = userEvent.setup();
    post.mockResolvedValue({ data: { id: "new-1", slug: "am5-cpu-guide" } });

    renderNew();

    await user.type(screen.getByPlaceholderText("Untitled Article"), "AM5 CPU Guide");
    await user.click(screen.getByRole("combobox", { name: "Topic" }));
    await user.click(screen.getByRole("option", { name: "guide" }));
    await user.type(screen.getByRole("combobox", { name: "Tag" }), "AM5{Enter}");
    await user.click(screen.getByRole("button", { name: Product.Label[Product.Name.CPU] }));
    await user.click(screen.getByRole("button", { name: "Publish" }));

    await waitFor(() => expect(push).toHaveBeenCalledWith("/article/am5-cpu-guide"));
    expect(post).toHaveBeenCalledWith(
      "/article?topic=guide&part=cpu",
      expect.objectContaining({
        title: "AM5 CPU Guide",
        topic: ["guide"],
        part: ["cpu"],
        tag: ["am5"],
        status: ArticleStatus.Published,
      })
    );
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("saves a draft without query params when topic and part are empty", async () => {
    const user = userEvent.setup();
    post.mockResolvedValue({ data: { id: "new-2" } });

    renderNew();

    await user.type(screen.getByPlaceholderText("Untitled Article"), "Draft Note");
    await user.click(screen.getByRole("button", { name: "Save Draft" }));

    await waitFor(() => expect(push).toHaveBeenCalledWith("/article/new-2"));
    expect(post).toHaveBeenCalledWith(
      "/article",
      expect.objectContaining({
        title: "Draft Note",
        status: ArticleStatus.Draft,
      })
    );
  });

  it("shows a validation error and does not post when the title is too short", async () => {
    const user = userEvent.setup();
    renderNew();

    await user.type(screen.getByPlaceholderText("Untitled Article"), "Hi");
    await user.click(screen.getByRole("button", { name: "Publish" }));

    expect(await screen.findByText("Title must be at least 3 characters")).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });
});
