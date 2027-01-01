import { Article, ArticleStatus, ContentName } from "@pc-builder/shared/article";
import { Roles } from "@pc-builder/shared/user";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AuthContext } from "@/features/auth/components/provider/AuthContext";

import { storeLocalDraft } from "../../utils/localDraft";
import { EditArticleClient } from "./EditArticleClient";

const put = vi.hoisted(() => vi.fn());
const del = vi.hoisted(() => vi.fn());
const push = vi.hoisted(() => vi.fn());
const refresh = vi.hoisted(() => vi.fn());
const back = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({
  default: { put, delete: del },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, refresh, back }),
}));

const updatedAt = new Date("2026-05-01T10:00:00.000Z");

const baseArticle: Article = {
  id: "art-1",
  slug: "gpu-buying-guide",
  title: "GPU Buying Guide",
  standfirst: "Pick the right card.",
  topic: ["guide"],
  part: ["gpu"],
  tag: [],
  status: ArticleStatus.Published,
  content: [{ id: "p-1", type: ContentName.Paragraph, content: "First paragraph." }],
  author: "Alice",
  createdAt: new Date("2026-04-01T10:00:00.000Z"),
  updatedAt,
  publishedAt: new Date("2026-04-02T10:00:00.000Z"),
  views: 100,
};

function renderEditor(article: Article = baseArticle) {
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
        <EditArticleClient article={article} />
      </AuthContext.Provider>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  localStorage.clear();
  put.mockReset();
  del.mockReset();
  push.mockReset();
  refresh.mockReset();
  back.mockReset();
});

describe("EditArticleClient", () => {
  it("submits updated fields with updatedAt and redirects to the saved article", async () => {
    const user = userEvent.setup();
    put.mockResolvedValue({ data: { id: "art-1", slug: "new-gpu-guide" } });

    renderEditor();

    const titleInput = screen.getByPlaceholderText("Untitled Article");
    await user.clear(titleInput);
    await user.type(titleInput, "New GPU Guide");
    await user.click(screen.getByRole("button", { name: "Update" }));

    await waitFor(() => expect(push).toHaveBeenCalledWith("/article/new-gpu-guide"));
    expect(put).toHaveBeenCalledWith(
      "/article/art-1",
      expect.objectContaining({
        title: "New GPU Guide",
        status: ArticleStatus.Published,
        updatedAt,
      })
    );
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("deletes only when the user confirms", async () => {
    const user = userEvent.setup();
    const confirmSpy = vi
      .spyOn(window, "confirm")
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(true);
    del.mockResolvedValue({ data: {} });

    renderEditor();

    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(del).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/article"));
    expect(del).toHaveBeenCalledExactlyOnceWith("/article/art-1");
    confirmSpy.mockRestore();
  });

  it("offers to restore unsaved local draft changes", async () => {
    const user = userEvent.setup();
    storeLocalDraft("user-1", "art-1", {
      info: {
        title: "Recovered Title",
        standfirst: "Pick the right card.",
        topic: ["guide"],
        part: ["gpu"],
        tag: [],
      },
      content: baseArticle.content,
      savedAt: new Date("2026-05-02T12:00:00.000Z"),
      updatedAt,
    });

    renderEditor();

    expect(screen.getByRole("status")).toHaveTextContent("This browser has unsaved changes");
    await user.click(screen.getByRole("button", { name: "Restore" }));

    expect(screen.getByPlaceholderText("Untitled Article")).toHaveValue("Recovered Title");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
