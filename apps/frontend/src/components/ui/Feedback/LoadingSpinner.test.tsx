import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LoadingSpinner } from "./LoadingSpinner";

describe("LoadingSpinner", () => {
  it("uppercases the loading text when provided", () => {
    render(<LoadingSpinner text="Loading parts" />);
    expect(screen.getByText("LOADING PARTS")).toBeInTheDocument();
  });

  it("omits text when none is given", () => {
    const { container } = render(<LoadingSpinner />);
    expect(container.textContent).toBe("");
  });
});
