import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import PartPicture from "./PartPicture";

describe("PartPicture", () => {
  it("shows the default icon when no source is given", () => {
    const { container } = render(<PartPicture part="cpu" />);
    const img = container.querySelector("img")!;
    expect(img).toHaveAttribute("src", "/images/icons/cpu.png");
    expect(img).toHaveAttribute("alt", "");
  });

  it("shows the provided image", () => {
    render(<PartPicture part="gpu" src="https://example.com/gpu.png" />);
    expect(screen.getByRole("img", { name: "gpu" })).toHaveAttribute(
      "src",
      "https://example.com/gpu.png"
    );
  });

  it("falls back to the default icon and calls onError when loading fails", () => {
    const onError = vi.fn();
    const { container } = render(
      <PartPicture part="ram" src="https://example.com/broken.png" onError={onError} />
    );

    fireEvent.error(screen.getByRole("img", { name: "ram" }));

    expect(onError).toHaveBeenCalledOnce();
    expect(container.querySelector("img")).toHaveAttribute("src", "/images/icons/ram.png");
  });

  it("tries a new source again after an earlier source failed", () => {
    const { rerender } = render(<PartPicture part="ssd" src="https://example.com/bad.png" />);
    fireEvent.error(screen.getByRole("img", { name: "ssd" }));
    expect(screen.queryByRole("img", { name: "ssd" })).not.toBeInTheDocument();

    rerender(<PartPicture part="ssd" src="https://example.com/good.png" />);
    expect(screen.getByRole("img", { name: "ssd" })).toHaveAttribute(
      "src",
      "https://example.com/good.png"
    );
  });
});
