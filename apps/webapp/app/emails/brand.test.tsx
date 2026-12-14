// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { render } from "@react-email/components";
import { describe, expect, it } from "vitest";

import type { InviteWithInviterAndOrg } from "~/modules/invite/types";
import { SERVER_URL } from "~/utils/env";
import { invitationTemplateString } from "./invite-template";
import { LogoForEmail } from "./logo";

const invite = {
  id: "invite_1",
  inviteeEmail: "sam@example.com",
  inviter: { firstName: "Alex", lastName: "Doe", displayName: null },
  organization: { name: "Acme Workspace", customEmailFooter: null },
} as InviteWithInviterAndOrg;

describe("email branding", () => {
  it("shows the Asset Tracker logo", async () => {
    const html = await render(<LogoForEmail />);

    expect(html).toContain(`src="${SERVER_URL}/static/brand/logo-full.png"`);
    expect(html).toContain('alt="Asset Tracker logo"');
  });

  it("writes the invitation as Asset Tracker", async () => {
    const html = await invitationTemplateString({ invite, token: "t" });

    expect(html).toContain("Invitation to join Asset Tracker");
    expect(html).toContain("The Asset Tracker Team");
    expect(html).not.toMatch(/shelf/i);
  });

  // Text mixed with `{brand.name}` renders as `a<!-- -->b`, and a <title> shows that
  // comment to the reader instead of hiding it
  it("writes the brand name into email titles as one piece of text", () => {
    const split = readdirSync(__dirname)
      .filter((file) => file.endsWith(".tsx") && !file.includes(".test."))
      .filter((file) =>
        /<title>[^<`]+\{brand\./.test(
          readFileSync(`${__dirname}/${file}`, "utf8")
        )
      );

    expect(split).toEqual([]);
  });
});
