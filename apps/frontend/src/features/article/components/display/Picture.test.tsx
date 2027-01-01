import { ContentName } from "@pc-builder/shared/article";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Picture } from "./Picture";

describe("Picture", () => {
  it("renders the image with its alt text and caption", () => {
    render(
      <Picture
        content={{
          id: "img1",
          type: ContentName.Image,
          src: "https://example.com/case.jpg",
          alt: "ATX tower",
          caption: "Front airflow mesh",
        }}
      />
    );

    expect(screen.getByRole("img", { name: "ATX tower" })).toHaveAttribute(
      "src",
      "https://example.com/case.jpg"
    );
    expect(screen.getByText("Front airflow mesh")).toBeInTheDocument();
  });

  it("falls back to the placeholder src and caption or default alt when missing", () => {
    const { rerender } = render(
      <Picture
        content={{
          id: "img2",
          type: ContentName.Image,
          src: "",
          caption: "Board layout",
        }}
      />
    );

    expect(screen.getByRole("img", { name: "Board layout" })).toHaveAttribute(
      "src",
      "/images/icons/pc.png"
    );

    rerender(
      <Picture
        content={{
          id: "img3",
          type: ContentName.Image,
          src: "",
          caption: "",
        }}
      />
    );

    expect(screen.getByRole("img", { name: "Article image" })).toBeInTheDocument();
    expect(document.querySelector("figcaption")).not.toBeInTheDocument();
  });
});
