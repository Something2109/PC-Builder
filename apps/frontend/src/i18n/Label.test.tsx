import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { I18nProvider } from "./client";
import { Label } from "./Label";
import { clientMessagesOf } from "./messages";

describe("Label", () => {
  it("renders English labels by default", () => {
    render(<Label of="Graphic Card" />);
    expect(screen.getByText("Graphic Card")).toBeInTheDocument();
  });

  it("translates known labels in Vietnamese and falls back to English for unknown keys", () => {
    render(
      <I18nProvider locale="vi" messages={clientMessagesOf("vi")}>
        <span>
          <Label of="Graphic Card" />
        </span>
        <span>
          <Label of="Custom Socket X" />
        </span>
      </I18nProvider>
    );

    expect(screen.getByText("Card đồ họa")).toBeInTheDocument();
    expect(screen.getByText("Custom Socket X")).toBeInTheDocument();
  });
});
