import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ServerTablePagination } from "./ServerTablePagination";

const push = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

beforeEach(() => {
  push.mockReset();
});

describe("ServerTablePagination", () => {
  it("builds page links preserving filters and navigates when page size changes", async () => {
    const user = userEvent.setup();

    render(
      <ServerTablePagination
        pathname="/part/cpu"
        query="brand=amd"
        total={120}
        page={2}
        pageSize={50}
        entryLabel="parts"
      />
    );

    expect(screen.getByRole("link", { name: "Page 1" })).toHaveAttribute(
      "href",
      "/part/cpu?brand=amd"
    );
    expect(screen.getByRole("link", { name: "Page 3" })).toHaveAttribute(
      "href",
      "/part/cpu?brand=amd&page=3"
    );
    expect(screen.getByText(/parts/)).toBeInTheDocument();

    await user.selectOptions(screen.getByRole("combobox"), "20");
    expect(push).toHaveBeenCalledExactlyOnceWith("/part/cpu?brand=amd&limit=20");
  });
});
