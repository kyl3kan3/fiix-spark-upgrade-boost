import { beforeEach, describe, expect, it, vi } from "vitest";
import { FunctionsHttpError } from "@supabase/supabase-js";

const invoke = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke } } }));

import { sendTestEmail, sendTestSms } from "./notificationSenders";

describe("test messages", () => {
  beforeEach(() => invoke.mockReset());

  it("asks for a test message and reports where the server sent it", async () => {
    invoke.mockResolvedValue({ data: { success: true, to: "owner@example.com" }, error: null });

    await expect(sendTestEmail()).resolves.toBe("owner@example.com");
    expect(invoke).toHaveBeenCalledWith("send-email", { body: { notificationType: "test" } });
  });

  it("shows the reason the server gives for refusing", async () => {
    const response = new Response(JSON.stringify({ success: false, error: "Try again tomorrow." }), { status: 429 });
    invoke.mockResolvedValue({ data: null, error: new FunctionsHttpError(response) });

    await expect(sendTestSms()).rejects.toThrow("Try again tomorrow.");
  });

  it("falls back to the library's message when the server gives no reason", async () => {
    invoke.mockResolvedValue({ data: null, error: new FunctionsHttpError(new Response("Bad gateway", { status: 502 })) });

    await expect(sendTestSms()).rejects.toThrow(/non-2xx/);
  });
});
