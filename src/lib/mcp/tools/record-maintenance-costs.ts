import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { ADD, dateInput, fail, getCaller, id, instantReader, reply, requireVisible, text } from "../shared";

export default defineTool({
  name: "record_maintenance_costs",
  title: "Record maintenance costs",
  description: "Record up to 50 labor, parts, contractor, downtime or other costs, including past costs. Repeating a call records them again.",
  inputSchema: {
    costs: z.array(z.object({
      amount: z.number().min(0),
      category: z.enum(["labor", "parts", "contractor", "downtime", "other"]),
      maintenance_type: z.enum(["preventive", "reactive", "other"]),
      currency: z.string().regex(/^[A-Z]{3}$/).optional().describe("Defaults to USD."),
      incurred_at: dateInput,
      description: text.optional(),
      asset_id: id("Asset").optional(),
      work_order_id: id("Work order").optional(),
    }).strict()).min(1).max(50),
  },
  annotations: ADD,
  handler: async ({ costs }, ctx) => {
    const caller = await getCaller(ctx);
    const { sb, companyId } = caller;
    await requireVisible(sb, "assets", costs.map((row) => row.asset_id));
    await requireVisible(sb, "work_orders", costs.map((row) => row.work_order_id));
    const instant = await instantReader(caller);
    const { data, error } = await sb.from("maintenance_costs").insert(
      costs.map((row) => ({ ...row, incurred_at: instant(row.incurred_at), company_id: companyId, created_by: caller.userId })),
      { defaultToNull: false },
    ).select("id");
    if (error) fail(error);
    return reply(`Recorded ${data.length}.`, { created: data });
  },
});
