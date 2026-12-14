import { render, screen } from "@testing-library/react";
import type * as ReactRouter from "react-router";
import { describe, expect, it, vi } from "vitest";

import { brand } from "~/config/brand";
import OnboardingLayout from "~/routes/_welcome+/_layout";

// why: the child screen needs a router and loader data
vi.mock("react-router", async (importOriginal) => ({
  ...(await importOriginal<typeof ReactRouter>()),
  Outlet: () => null,
}));

// why: loads the third-party support chat from root loader data
vi.mock("~/components/marketing/crisp", () => ({ useCrisp: () => {} }));

describe("onboarding layout", () => {
  it("links to the source code on the welcome screens", () => {
    render(<OnboardingLayout />);

    expect(screen.getByRole("link", { name: /source code/i })).toHaveAttribute(
      "href",
      brand.sourceCodeUrl
    );
  });
});
