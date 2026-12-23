import { createClient } from "npm:@supabase/supabase-js@2";
import { createOpenAICompatible } from "npm:@ai-sdk/openai-compatible@3.0.7";
import { generateText, Output, type LanguageModel } from "npm:ai@7";
import { corsHeadersForRequest } from "../_shared/cors.ts";
import { claimAiRequest } from "../_shared/aiLimit.ts";
import { isInternalCall } from "../_shared/internalCall.ts";
import { z } from "npm:zod@4";

const PROJECT_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

function admin() {
  return createClient(PROJECT_URL, SERVICE_ROLE, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const TriageSchema = z.object({
  urgency: z.enum(["low", "medium", "high", "critical"]),
  category: z.enum(["plumbing", "electrical", "hvac", "structural", "appliance", "safety", "general"]),
  suggested_assignee_role: z.enum(["technician", "manager", "administrator"]),
  summary: z.string(),
  reasoning: z.string(),
});

Deno.serve(async (req) => {
  const corsHeaders = corsHeadersForRequest(req);
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const sb = admin();
    // Only internal callers (the public_requests trigger and self-heal) may invoke.
    if (!(await isInternalCall(req, sb, "triage-request"))) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeadersForRequest(req), "Content-Type": "application/json" },
      });
    }

    const body = await req.json().catch(() => ({}));
    const requestId: string | undefined = body.request_id;
    if (!requestId) {
      return new Response(JSON.stringify({ error: "request_id required" }), {
        status: 400,
        headers: { ...corsHeadersForRequest(req), "Content-Type": "application/json" },
      });
    }

    const { data: request, error: reqErr } = await sb
      .from("public_requests")
      .select("id, company_id, title, description, location_text, type")
      .eq("id", requestId)
      .maybeSingle();

    if (reqErr || !request) {
      return new Response(JSON.stringify({ error: "request not found" }), {
        status: 404,
        headers: { ...corsHeadersForRequest(req), "Content-Type": "application/json" },
      });
    }

    // Skip if already triaged successfully
    const { data: existing } = await sb
      .from("public_request_triage")
      .select("id, status")
      .eq("request_id", requestId)
      .maybeSingle();
    if (existing && existing.status === "ready") {
      return new Response(JSON.stringify({ ok: true, skipped: true }), {
        headers: { ...corsHeadersForRequest(req), "Content-Type": "application/json" },
      });
    }

    if (!LOVABLE_API_KEY) {
      await sb.from("public_request_triage").upsert({
        request_id: requestId,
        company_id: request.company_id,
        status: "failed",
        error_message: "LOVABLE_API_KEY not configured",
      }, { onConflict: "request_id" });
      return new Response(JSON.stringify({ error: "ai key missing" }), {
        status: 500,
        headers: { ...corsHeadersForRequest(req), "Content-Type": "application/json" },
      });
    }

    const allowance = await claimAiRequest(sb, request.company_id, "ai-triage");
    if (!allowance.allowed) {
      await sb.from("public_request_triage").upsert({
        request_id: requestId,
        company_id: request.company_id,
        status: "failed",
        error_message: allowance.message,
      }, { onConflict: "request_id" });
      return new Response(JSON.stringify({ error: allowance.message }), {
        status: 429,
        headers: { ...corsHeadersForRequest(req), "Content-Type": "application/json" },
      });
    }

    const gateway = createOpenAICompatible({
      name: "lovable",
      baseURL: "https://ai.gateway.lovable.dev/v1",
      headers: {
        "Lovable-API-Key": LOVABLE_API_KEY,
        "X-Lovable-AIG-SDK": "vercel-ai-sdk",
      },
    });

    const prompt = `You are a maintenance request triage assistant. Analyze this incoming request and assign urgency, category, and a suggested assignee role.

Title: ${request.title ?? "(none)"}
Description: ${request.description ?? "(none)"}
Location: ${request.location_text ?? "(none)"}
Reported type: ${request.type ?? "(none)"}

Be conservative with "critical" — reserve it for safety hazards, flooding, no power/heat, or anything that puts people/property at immediate risk.`;

    try {
      const { output } = await generateText({
        model: gateway("google/gemini-3-flash-preview") as unknown as LanguageModel,
        prompt,
        output: Output.object({ schema: TriageSchema }),
      });

      await sb.from("public_request_triage").upsert({
        request_id: requestId,
        company_id: request.company_id,
        urgency: output.urgency,
        category: output.category,
        suggested_assignee_role: output.suggested_assignee_role,
        summary: output.summary,
        reasoning: output.reasoning,
        model_version: "google/gemini-3-flash-preview",
        status: "ready",
        error_message: null,
      }, { onConflict: "request_id" });

      return new Response(JSON.stringify({ ok: true, triage: output }), {
        headers: { ...corsHeadersForRequest(req), "Content-Type": "application/json" },
      });
    } catch (e) {
      const msg = (e as Error).message;
      await sb.from("public_request_triage").upsert({
        request_id: requestId,
        company_id: request.company_id,
        status: "failed",
        error_message: msg.slice(0, 500),
      }, { onConflict: "request_id" });
      console.error("triage AI error", e);
      return new Response(JSON.stringify({ error: msg }), {
        status: 502,
        headers: { ...corsHeadersForRequest(req), "Content-Type": "application/json" },
      });
    }
  } catch (e) {
    console.error("triage fatal", e);
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500,
      headers: { ...corsHeadersForRequest(req), "Content-Type": "application/json" },
    });
  }
});
