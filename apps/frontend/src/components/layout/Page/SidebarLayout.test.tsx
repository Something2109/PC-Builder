import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { SidebarLayout } from "./SidebarLayout";

describe("SidebarLayout", () => {
  it("renders the title, sidebar, and main content", () => {
    render(
      <SidebarLayout title="Filters" sidebar={<p>Socket AM5</p>}>
        <main>Results list</main>
      </SidebarLayout>
    );

    expect(screen.getAllByRole("heading", { name: "Filters" })).toHaveLength(2);
    expect(screen.getAllByText("Socket AM5")).toHaveLength(2);
    expect(screen.getByText("Results list")).toBeInTheDocument();
  });

  it("opens the collapsible sidebar panel when its summary is clicked", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <SidebarLayout title="Filters" sidebar={<p>Price range</p>}>
        <div>Catalog</div>
      </SidebarLayout>
    );

    const details = container.querySelector("details")!;
    const summary = container.querySelector("summary")!;

    expect(details.open).toBe(false);
    await user.click(summary);
    expect(details.open).toBe(true);
  });
});
