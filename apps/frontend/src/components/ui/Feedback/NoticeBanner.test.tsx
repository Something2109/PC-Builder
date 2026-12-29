import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { NoticeBanner } from "./NoticeBanner";

describe("NoticeBanner", () => {
  it("renders nothing when notice is null", () => {
    const { container } = render(<NoticeBanner notice={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("announces success and error notices in a status region", () => {
    const { rerender } = render(<NoticeBanner notice={{ type: "success", message: "Saved" }} />);
    expect(screen.getByRole("status")).toHaveTextContent("Saved");

    rerender(<NoticeBanner notice={{ type: "error", message: "Failed to save" }} />);
    expect(screen.getByRole("status")).toHaveTextContent("Failed to save");
  });
});
