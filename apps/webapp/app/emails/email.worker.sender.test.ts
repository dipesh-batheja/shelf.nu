// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { triggerEmail } from "./email.worker.server";

// why: avoid actual SMTP calls during tests
vi.mock("~/emails/transporter.server", () => ({
  transporter: { sendMail: vi.fn().mockResolvedValue({}) },
}));

// why: a server with no SMTP_FROM set is the case under test
vi.mock("../utils/env", () => ({
  SMTP_FROM: undefined,
  SUPPORT_EMAIL: "support@example.com",
}));

// why: scheduler is not needed for triggerEmail unit tests
vi.mock("~/utils/scheduler.server", () => ({
  QueueNames: { emailQueue: "email" },
  scheduler: { work: vi.fn() },
}));

const { transporter } = await import("~/emails/transporter.server");

describe("triggerEmail without SMTP_FROM", () => {
  it("sends under the brand name", async () => {
    await triggerEmail({
      to: "user@example.com",
      subject: "Test Subject",
      text: "Test body",
    });

    expect(transporter.sendMail).toHaveBeenCalledWith(
      expect.objectContaining({ from: '"Asset Tracker" <hello@example.com>' })
    );
  });
});
