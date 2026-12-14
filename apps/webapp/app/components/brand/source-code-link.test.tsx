import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SourceCodeLink } from "./source-code-link";

describe("SourceCodeLink", () => {
  it("offers the source of this fork in a new tab", () => {
    render(<SourceCodeLink />);

    const link = screen.getByRole("link", { name: /source code/i });
    expect(link).toHaveAttribute(
      "href",
      "https://github.com/dipesh-batheja/shelf.nu/tree/netling"
    );
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });
});
