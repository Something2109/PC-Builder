import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { VerticalCollapsible } from "./Collapsible";

describe("VerticalCollapsible", () => {
  it("places the first child in summary and the rest in the collapsible body", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <VerticalCollapsible open={false}>
        <span>Socket</span>
        <span>AM5</span>
        <span>LGA1700</span>
      </VerticalCollapsible>
    );

    const details = container.querySelector("details")!;
    const summary = container.querySelector("summary")!;

    expect(summary).toHaveTextContent("Socket");
    expect(screen.getByText("AM5")).toBeInTheDocument();
    expect(screen.getByText("LGA1700")).toBeInTheDocument();
    expect(details.open).toBe(false);

    await user.click(summary);
    expect(details.open).toBe(true);
  });

  it("is open by default", () => {
    const { container } = render(
      <VerticalCollapsible>
        <span>Brand</span>
        <span>AMD</span>
      </VerticalCollapsible>
    );

    expect(container.querySelector("details")!.open).toBe(true);
  });
});
