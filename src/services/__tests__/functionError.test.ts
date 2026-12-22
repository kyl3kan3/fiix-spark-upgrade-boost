import { describe, expect, it, vi } from "vitest";
import { FunctionsHttpError } from "@supabase/supabase-js";

const invoke = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke } } }));

import { callGptVision } from "@/components/vendors/import/services/gptVisionService";
import { extractAssetsFromDocument } from "@/services/assetExtractionService";
import { sendAssistantMessage } from "@/services/assistantService";

describe("reaching the daily AI limit", () => {
  it.each([
    ["the assistant", () => sendAssistantMessage([{ id: "1", role: "user", content: "Hi" }])],
    ["reading assets from a document", () => extractAssetsFromDocument({ id: "1", storage_path: "a.pdf", mime_type: null })],
    ["reading vendors from an image", () => callGptVision("aGk=")],
  ])("%s shows the reason", async (_name, call) => {
    const error = "Your company has used today's 50 AI requests.";
    invoke.mockResolvedValue({
      data: null,
      error: new FunctionsHttpError(new Response(JSON.stringify({ error }), { status: 429 })),
    });

    await expect(call()).rejects.toThrow(error);
  });
});
