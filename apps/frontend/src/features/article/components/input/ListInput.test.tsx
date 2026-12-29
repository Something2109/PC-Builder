import { ContentName } from "@pc-builder/shared/article";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { ListInput } from "./ListInput";

describe("ListInput", () => {
  it("shows the bullet symbol and reports changes", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    function Controlled() {
      const [symbol, setSymbol] = useState("•");
      return (
        <ListInput
          item={{ type: ContentName.List, symbol }}
          onChange={(changes) => {
            onChange(changes);
            if (changes.symbol !== undefined) setSymbol(changes.symbol);
          }}
        />
      );
    }

    render(<Controlled />);

    const input = screen.getByDisplayValue("•");
    await user.clear(input);
    await user.type(input, "-");

    expect(input).toHaveValue("-");
    expect(onChange).toHaveBeenLastCalledWith({ symbol: "-" });
  });
});
