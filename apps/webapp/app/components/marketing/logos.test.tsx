import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  ShelfFullLogo,
  ShelfMobileLogo,
  ShelfSidebarLogo,
  ShelfSymbolLogo,
} from "./logos";

describe("logos", () => {
  it.each([
    ["full logo", <ShelfFullLogo key="full" />, "/static/brand/logo-full.png"],
    ["symbol", <ShelfSymbolLogo key="symbol" />, "/static/brand/symbol.png"],
    [
      "mobile header",
      <ShelfMobileLogo key="mobile" />,
      "/static/brand/logo-full.png",
    ],
    [
      "open sidebar",
      <ShelfSidebarLogo key="open" minimized={false} />,
      "/static/brand/logo-full.png",
    ],
    [
      "closed sidebar",
      <ShelfSidebarLogo key="closed" minimized />,
      "/static/brand/symbol.png",
    ],
  ])("shows the Asset Tracker image for the %s", (_name, logo, src) => {
    render(logo);

    expect(
      screen.getByRole("img", { name: "Asset Tracker logo" })
    ).toHaveAttribute("src", src);
  });
});
