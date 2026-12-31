import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { ADD, fail, getCaller, id, name, reply, requireVisible, text } from "../shared";

export default defineTool({
  name: "create_checklist",
  title: "Add checklist",
  description: "Add a checklist or recurring preventive maintenance schedule with its steps and assets.",
  inputSchema: {
    name,
    description: text.optional(),
    type: z.enum(["safety", "equipment", "maintenance", "quality", "general"]).optional().describe("Defaults to maintenance."),
    frequency: z.enum(["one-time", "twice-daily", "daily", "weekly", "biweekly", "monthly", "quarterly", "annually"]).optional().describe("Defaults to one-time."),
    items: z.array(z.object({
      title: name,
      description: text.optional(),
      item_type: z.enum(["checkbox", "text", "number", "date"]).optional().describe("Defaults to checkbox."),
      is_required: z.boolean().optional(),
    }).strict()).min(1).max(100),
    asset_ids: z.array(id("Asset")).max(50).optional(),
  },
  annotations: ADD,
  handler: async ({ items, asset_ids = [], type, frequency, ...details }, ctx) => {
    const { sb, userId, companyId } = await getCaller(ctx);
    await requireVisible(sb, "assets", asset_ids);
    const { data: checklist, error } = await sb.from("checklists")
      .insert({ ...details, type: type ?? "maintenance", frequency: frequency ?? "one-time", company_id: companyId, created_by: userId })
      .select("id, name").single();
    if (error) fail(error);
    const checklist_id = checklist.id;
    const steps = await sb.from("checklist_items").insert(
      items.map((item, sort_order) => ({ ...item, checklist_id, sort_order })),
      { defaultToNull: false },
    );
    const links = steps.error || !asset_ids.length ? null : await sb.from("checklist_assets")
      .insert([...new Set(asset_ids)].map((asset_id) => ({ checklist_id, asset_id })));
    const schedule = steps.error || links?.error ? null : await sb.rpc("set_checklist_schedule", { _checklist_id: checklist_id });
    const problem = steps.error ?? links?.error ?? schedule?.error;
    if (problem) {
      throw new ToolError(`Checklist ${checklist_id} was created but is incomplete: ${problem.message}. Finish it in MaintenEase instead of creating it again.`);
    }
    return reply("Checklist added.", { row: checklist });
  },
});
