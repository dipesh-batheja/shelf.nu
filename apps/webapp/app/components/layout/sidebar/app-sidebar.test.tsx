import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import AppSidebar from "./app-sidebar";

const sidebarState = vi.hoisted(() => ({
  state: "expanded" as "expanded" | "collapsed",
  isMobile: false,
}));

// why: the sidebar frame needs a provider and the viewport hooks it reads
vi.mock("./sidebar", () => {
  const Slot = ({ children }: { children?: ReactNode }) => (
    <div>{children}</div>
  );
  return {
    Sidebar: Slot,
    SidebarContent: Slot,
    SidebarFooter: Slot,
    SidebarHeader: Slot,
    SidebarRail: Slot,
    useSidebar: () => sidebarState,
  };
});

// why: menu items, workspace switcher and user menu all read layout loader data
vi.mock("~/hooks/use-sidebar-nav-items", () => ({
  useSidebarNavItems: () => ({ topMenuItems: [], bottomMenuItems: [] }),
}));
vi.mock("./sidebar-nav", () => ({ default: () => null }));
vi.mock("./organization-selector", () => ({ default: () => null }));
vi.mock("./sidebar-user-menu", () => ({ default: () => null }));

// why: the logo links with react-router, which has no router here
vi.mock("~/components/marketing/logos", () => ({
  ShelfSidebarLogo: () => null,
}));

describe("AppSidebar", () => {
  beforeEach(() => {
    sidebarState.state = "expanded";
    sidebarState.isMobile = false;
  });

  it("links to the source code", () => {
    render(<AppSidebar />);

    expect(
      screen.getByRole("link", { name: /source code/i })
    ).toHaveTextContent("Source code");
  });

  it("keeps the source link as a named icon when collapsed", () => {
    sidebarState.state = "collapsed";

    render(<AppSidebar />);

    const link = screen.getByRole("link", { name: /source code/i });
    expect(link.querySelector("svg")).toBeInTheDocument();
    expect(link).toHaveAttribute("title", "Source code");
    expect(link.className).not.toContain("hidden");
  });

  it("keeps the full text in the mobile drawer", () => {
    // The drawer is full width even when the desktop sidebar is collapsed
    sidebarState.state = "collapsed";
    sidebarState.isMobile = true;

    render(<AppSidebar />);

    const link = screen.getByRole("link", { name: /source code/i });
    expect(link.querySelector("svg")).not.toBeInTheDocument();
  });
});
