import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { ADD, fail, getCaller, id, name, reply, requireVisible } from "../shared";

export default defineTool({
  name: "create_meter",
  title: "Add meter",
  description: "Add an hour, mileage or usage meter to an asset.",
  inputSchema: {
    asset_id: id("Asset"),
    name,
    unit: z.string().trim().min(1).max(30).optional().describe("Defaults to hrs."),
    current_reading: z.number().min(0).optional().describe("Defaults to 0."),
  },
  annotations: ADD,
  handler: async ({ unit, current_reading, ...meter }, ctx) => {
    const { sb, companyId } = await getCaller(ctx);
    await requireVisible(sb, "assets", [meter.asset_id]);
    const { data, error } = await sb.from("asset_meters")
      .insert({ ...meter, unit: unit ?? "hrs", current_reading: current_reading ?? 0, company_id: companyId })
      .select().single();
    if (error) fail(error);
    return reply("Meter added.", { row: data });
  },
});
