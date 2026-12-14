import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { RolesHelpLink } from "./roles-help-link";

describe("RolesHelpLink", () => {
  it("points nowhere outside the white-label build", () => {
    render(<RolesHelpLink />);

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
