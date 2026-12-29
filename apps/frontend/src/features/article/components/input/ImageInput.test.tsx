import { ContentName } from "@pc-builder/shared/article";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ImageInput } from "./ImageInput";

const post = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({
  default: { post },
}));

function renderImageInput(
  item: { type: ContentName.Image; src: string; alt?: string; caption: string },
  onChange = vi.fn()
) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return {
    onChange,
    ...render(
      <QueryClientProvider client={client}>
        <ImageInput item={item} onChange={onChange} />
      </QueryClientProvider>
    ),
  };
}

beforeEach(() => {
  post.mockReset();
});

describe("ImageInput", () => {
  it("uploads a file, shows pending state, and updates src while clearing alt", async () => {
    const user = userEvent.setup();
    let resolvePost!: (val: { data: { url: string } }) => void;
    post.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePost = resolve;
        })
    );

    const { container, onChange } = renderImageInput({
      type: ContentName.Image,
      src: "",
      alt: "Old alt",
      caption: "",
    });

    expect(screen.getByText("Upload an image file")).toBeInTheDocument();

    const fileInput = container.querySelector<HTMLInputElement>('input[type="file"]')!;
    await user.upload(fileInput, new File(["bytes"], "photo.png", { type: "image/png" }));

    expect(await screen.findByText("Uploading Image...")).toBeInTheDocument();

    resolvePost({ data: { url: "https://cdn.example/photo.png" } });
    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith({
        src: "https://cdn.example/photo.png",
        alt: undefined,
      })
    );
  });

  it("alerts when upload fails", async () => {
    const user = userEvent.setup();
    const alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    post.mockRejectedValueOnce(new Error("fail"));

    const { container } = renderImageInput({
      type: ContentName.Image,
      src: "",
      caption: "",
    });

    const fileInput = container.querySelector<HTMLInputElement>('input[type="file"]')!;
    await user.upload(fileInput, new File(["bytes"], "bad.png", { type: "image/png" }));

    await waitFor(() =>
      expect(alertSpy).toHaveBeenCalledWith("Image upload failed. Please try again.")
    );
    alertSpy.mockRestore();
    errorSpy.mockRestore();
  });

  it("shows an existing image, removes it, and edits the caption", async () => {
    const user = userEvent.setup();
    const { onChange } = renderImageInput({
      type: ContentName.Image,
      src: "https://example.com/rig.jpg",
      alt: "Rig",
      caption: "My build",
    });

    expect(screen.getByRole("img", { name: "My build" })).toHaveAttribute(
      "src",
      "https://example.com/rig.jpg"
    );

    await user.click(screen.getByRole("button", { name: "Remove Image" }));
    expect(onChange).toHaveBeenCalledWith({ src: "", alt: undefined });

    const caption = screen.getByPlaceholderText("Write a caption...");
    await user.type(caption, "!");
    expect(onChange).toHaveBeenLastCalledWith({ caption: "My build!" });
  });
});
