import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ArticleFilters, ArticleFiltersProps } from "./ArticleFilters";

const push = vi.hoisted(() => vi.fn());
const get = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/lib/axios", () => ({ default: { get } }));

function draw(props: Partial<ArticleFiltersProps> = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ArticleFilters topics={[]} tags={[]} {...props} />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  push.mockReset();
  get.mockReset();
  get.mockImplementation(async (url: string) => {
    if (url === "/article/topics") return { data: [{ name: "guide", count: 4 }] };
    if (url === "/article/tags") return { data: [{ name: "airflow", count: 3 }] };
    return { data: [] };
  });
});

describe("ArticleFilters", () => {
  it("makes no request before a dropdown is opened", () => {
    draw({ topics: ["guide"], tags: ["airflow"] });

    expect(get).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Remove guide" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove airflow" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Clear filters" })).toHaveAttribute("href", "/article");
  });

  it("navigates with repeated topic and tag params and drops page to return to page 1", async () => {
    const user = userEvent.setup();
    draw({ topics: ["guide"], tags: ["a%b"], q: "ram", limit: 20 });

    await user.click(screen.getByRole("combobox", { name: "Topic" }));
    await waitFor(() => expect(get).toHaveBeenCalledWith("/article/topics"));
    await user.click(screen.getByRole("option", { name: /introduction/ }));

    expect(push).toHaveBeenLastCalledWith(
      "/article?q=ram&topic=guide&topic=introduction&tag=a%25b&limit=20"
    );

    await user.click(screen.getByRole("combobox", { name: "Tag" }));
    await waitFor(() => expect(get).toHaveBeenCalledWith("/article/tags", { params: undefined }));
    await user.click(await screen.findByRole("option", { name: /airflow/ }));

    expect(push).toHaveBeenLastCalledWith(
      "/article?q=ram&topic=guide&tag=a%25b&tag=airflow&limit=20"
    );
  });

  it("clears a single selected tag back to /article", async () => {
    const user = userEvent.setup();
    draw({ tags: ["airflow"] });

    await user.click(screen.getByRole("button", { name: "Remove airflow" }));
    expect(push).toHaveBeenCalledExactlyOnceWith("/article");
  });

  it("shows a load error inside the tag dropdown", async () => {
    get.mockRejectedValueOnce(new Error("down"));
    const user = userEvent.setup();
    draw();

    await user.click(screen.getByRole("combobox", { name: "Tag" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Could not load tags");
  });
});
