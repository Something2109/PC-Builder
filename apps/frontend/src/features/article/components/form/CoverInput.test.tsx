import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CoverInput } from "./CoverInput";

const post = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({
  default: { post },
}));

function renderCover(value: string | undefined, onChange: (val: string | undefined) => void) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <CoverInput value={value} onChange={onChange} />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  post.mockReset();
});

describe("CoverInput", () => {
  it("shows empty state, selects a preset gradient, and closes the selector", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    renderCover(undefined, onChange);

    expect(screen.getByText("No cover image")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remove Cover" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Change Cover" }));
    expect(screen.getByText("Choose Cover Layout")).toBeInTheDocument();

    const presetButtons = screen
      .getAllByRole("button")
      .filter((btn) => btn.getAttribute("style")?.includes("linear-gradient"));
    await user.click(presetButtons[0]);

    expect(onChange).toHaveBeenCalledWith(expect.stringContaining("linear-gradient"));
    expect(screen.queryByText("Choose Cover Layout")).not.toBeInTheDocument();
  });

  it("removes an existing cover and cancels the selector", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    renderCover("https://example.com/cover.png", onChange);

    expect(screen.getByRole("img", { name: "Cover" })).toHaveAttribute(
      "src",
      "https://example.com/cover.png"
    );

    await user.click(screen.getByRole("button", { name: "Change Cover" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByText("Choose Cover Layout")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Remove Cover" }));
    expect(onChange).toHaveBeenCalledWith(undefined);
  });

  it("uploads a custom photo and alerts on failure", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    post.mockResolvedValueOnce({ data: { url: "https://cdn.example/cover.png" } });

    const { container } = renderCover(undefined, onChange);

    await user.click(screen.getByRole("button", { name: "Change Cover" }));
    const fileInput = container.querySelector<HTMLInputElement>('input[type="file"]')!;
    const file = new File(["img"], "cover.png", { type: "image/png" });

    await user.upload(fileInput, file);
    await waitFor(() => expect(onChange).toHaveBeenCalledWith("https://cdn.example/cover.png"));
    expect(screen.queryByText("Choose Cover Layout")).not.toBeInTheDocument();

    post.mockRejectedValueOnce(new Error("network"));
    await user.click(screen.getByRole("button", { name: "Change Cover" }));
    await user.upload(
      container.querySelector<HTMLInputElement>('input[type="file"]')!,
      new File(["bad"], "bad.png", { type: "image/png" })
    );

    await waitFor(() => expect(alertSpy).toHaveBeenCalledWith("Cover image upload failed."));
    expect(screen.getByText("Choose Cover Layout")).toBeInTheDocument();

    alertSpy.mockRestore();
    errorSpy.mockRestore();
  });
});
