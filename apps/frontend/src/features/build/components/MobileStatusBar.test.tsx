import Build from "@pc-builder/shared/build";
import { BuildIssue, IssueCategory, IssueSeverity } from "@pc-builder/shared/build/issue";
import Part, { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { BuildProvider } from "../hooks/BuildContext";
import { ValidationProvider } from "../hooks/Validation";
import MobileStatusBar from "./MobileStatusBar";

const post = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { post } }));

const cpu: Part.Summary<Products.CPU> = {
  id: "cpu-1",
  part: Products.CPU,
  name: "Ryzen 5 7600",
  slug: "ryzen-5-7600",
  brand: "AMD",
  series: "Ryzen",
  image_url: "https://example.com/cpu.png",
};

const makeIssue = (overrides: Partial<BuildIssue>): BuildIssue =>
  ({
    code: "PART_REQUIRED",
    category: IssueCategory.MISSING_PART,
    severity: IssueSeverity.ERROR,
    params: { product: Products.MAIN },
    products: [Products.MAIN],
    parts: [],
    rule: "required",
    message: "Mainboard is required",
    ...overrides,
  }) as BuildIssue;

function show(initial: Build.Details<Part.Summary>, target = "compatibility") {
  if (Object.keys(initial).length > 0) {
    localStorage.setItem("pc-builder:build", JSON.stringify(initial));
  }
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <BuildProvider>
        <ValidationProvider>
          <MobileStatusBar target={target} />
        </ValidationProvider>
      </BuildProvider>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  localStorage.clear();
  post.mockReset();
});

describe("MobileStatusBar", () => {
  it("renders nothing when the build is empty", () => {
    const { container } = show({});

    expect(container).toBeEmptyDOMElement();
  });

  it("shows Checking... before the first result arrives", async () => {
    post.mockReturnValue(new Promise(() => {}));
    show({ [Products.CPU]: cpu }, "compat");

    const status = await screen.findByRole("status");
    expect(status).toHaveTextContent("Checking...");
    expect(screen.getByRole("link")).toHaveAttribute("href", "#compat");
  });

  it("shows Fully compatible when there are no issues", async () => {
    post.mockResolvedValue({ data: { issues: [] } });
    show({ [Products.CPU]: cpu });

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Fully compatible"));
  });

  it("shows No conflicts found and missing parts count when only parts are missing", async () => {
    post.mockResolvedValue({
      data: {
        issues: [
          makeIssue({ code: "PART_REQUIRED", category: IssueCategory.MISSING_PART }),
          makeIssue({ code: "STORAGE_REQUIRED", category: IssueCategory.MISSING_PART }),
        ],
      },
    });
    show({ [Products.CPU]: cpu });

    await waitFor(() => {
      const status = screen.getByRole("status");
      expect(status).toHaveTextContent("No conflicts found");
      expect(status).toHaveTextContent("2 still to choose");
    });
  });

  it("shows the issue count when there are compatibility errors", async () => {
    post.mockResolvedValue({
      data: {
        issues: [
          makeIssue({
            code: "COOLER_MULTIPLE",
            category: IssueCategory.CONFLICT,
            severity: IssueSeverity.ERROR,
            params: {},
          }),
          makeIssue({ code: "PART_REQUIRED", category: IssueCategory.MISSING_PART }),
        ],
      },
    });
    show({ [Products.CPU]: cpu });

    await waitFor(() => {
      const status = screen.getByRole("status");
      expect(status).toHaveTextContent("1 issue found");
      expect(status).toHaveTextContent("1 still to choose");
    });
  });

  it("shows a failure message when validation fails", async () => {
    post.mockRejectedValue(new Error("down"));
    show({ [Products.CPU]: cpu });

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Could not check compatibility")
    );
  });
});
