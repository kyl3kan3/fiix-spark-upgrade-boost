import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { ADD, dateInput, fail, getCaller, id, instantReader, name, reply, requireVisible, text } from "../shared";

export default defineTool({
  name: "create_work_order",
  title: "Create work order",
  description: "Create a work order for a job that still needs doing. For work already done in the past, use log_maintenance.",
  inputSchema: {
    title: name.describe("Short title for the work order."),
    description: text.optional().describe("Longer description of the work needed."),
    priority: z.enum(["low", "medium", "high", "urgent"]).optional().describe("Defaults to medium."),
    due_date: dateInput.optional(),
    asset_id: id("Asset").optional(),
    assigned_to: id("Team member").optional(),
    vendor_id: id("Vendor").optional(),
  },
  annotations: ADD,
  handler: async ({ description, priority, due_date, ...links }, ctx) => {
    const caller = await getCaller(ctx);
    const { sb, userId, companyId } = caller;
    await requireVisible(sb, "assets", [links.asset_id]);
    await requireVisible(sb, "profiles", [links.assigned_to]);
    await requireVisible(sb, "vendors", [links.vendor_id]);
    const { data, error } = await sb.from("work_orders").insert({
      ...links,
      description: description ?? "",
      priority: priority ?? "medium",
      status: "pending",
      due_date: due_date ? (await instantReader(caller))(due_date) : null,
      created_by: userId,
      company_id: companyId,
    }).select().single();
    if (error) fail(error);
    return reply(`Created work order ${data.id}.`, { row: data });
  },
});
