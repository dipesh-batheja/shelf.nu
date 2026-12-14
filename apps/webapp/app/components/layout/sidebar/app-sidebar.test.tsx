import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import AppSidebar from "./app-sidebar";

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
    useSidebar: () => ({ state: "expanded" }),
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
  it("links to the source code", () => {
    render(<AppSidebar />);

    expect(
      screen.getByRole("link", { name: /source code/i })
    ).toBeInTheDocument();
  });
});
