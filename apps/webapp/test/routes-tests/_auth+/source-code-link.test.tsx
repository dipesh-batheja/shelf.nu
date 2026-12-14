import { render, screen } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { describe, expect, it } from "vitest";

import AuthLayout from "~/routes/_auth+/_auth";
import QrLayout from "~/routes/qr+/route";

/** Pages people see without signing in must still offer the source (AGPL) */
describe.each([
  ["login and sign-up", AuthLayout],
  ["scanned QR code", QrLayout],
])("the %s layout", (_name, Layout) => {
  it("links to the source code", async () => {
    const Stub = createRoutesStub([
      { path: "/", Component: Layout, loader: () => ({}) },
    ]);
    render(<Stub />);

    expect(
      await screen.findByRole("link", { name: /source code/i })
    ).toBeInTheDocument();
  });
});
