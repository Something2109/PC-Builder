import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Cover } from "./Cover";

describe("Cover", () => {
  it("renders an image with alt text for a URL cover", () => {
    render(<Cover cover="https://example.com/cover.jpg" alt="PC build cover" />);

    const img = screen.getByRole("img", { name: "PC build cover" });
    expect(img).toHaveAttribute("src", "https://example.com/cover.jpg");
  });

  it("renders a gradient block instead of an image for preset gradients", () => {
    const gradient = "linear-gradient(to right, #8b5cf6, #6366f1)";
    const { container } = render(<Cover cover={gradient} alt="Gradient cover" />);

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(container.firstChild).toHaveStyle({ backgroundImage: gradient });
  });
});
