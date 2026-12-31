import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { ADD, dateInput, fail, getCaller, id, instantReader, reply, requireVisible, text } from "../shared";

export default defineTool({
  name: "record_asset_failures",
  title: "Record asset failures",
  description: "Record up to 50 equipment breakdowns with their real dates, causes and downtime. Repeating a call records them again.",
  inputSchema: {
    failures: z.array(z.object({
      asset_id: id("Asset"),
      failed_at: dateInput,
      resolved_at: dateInput.optional(),
      downtime_minutes: z.number().int().min(0).optional(),
      severity: z.enum(["low", "medium", "high", "critical"]).optional().describe("Defaults to medium."),
      root_cause: text.optional(),
      notes: text.optional(),
      work_order_id: id("Work order").optional(),
    }).strict()).min(1).max(50),
  },
  annotations: ADD,
  handler: async ({ failures }, ctx) => {
    const caller = await getCaller(ctx);
    const { sb, companyId } = caller;
    await requireVisible(sb, "assets", failures.map((row) => row.asset_id));
    await requireVisible(sb, "work_orders", failures.map((row) => row.work_order_id));
    const instant = await instantReader(caller);
    const { data, error } = await sb.from("asset_failure_events").insert(
      failures.map((row) => ({ ...row, failed_at: instant(row.failed_at), resolved_at: instant(row.resolved_at), company_id: companyId })),
      { defaultToNull: false },
    ).select("id");
    if (error) fail(error);
    return reply(`Recorded ${data.length}.`, { created: data });
  },
});
