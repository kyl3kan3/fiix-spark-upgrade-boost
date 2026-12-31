import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { ADD, createMissing, getCaller, id, name, requireVisible, text } from "../shared";

export default defineTool({
  name: "create_assets",
  title: "Add assets",
  description: "Add up to 50 pieces of equipment, each optionally linked to a location and a parent asset. Assets already saved with the same name, serial number and location are skipped.",
  inputSchema: {
    assets: z.array(z.object({
      name,
      description: text.optional(),
      model: text.optional(),
      serial_number: text.optional(),
      purchase_date: z.string().date().optional().describe("YYYY-MM-DD."),
      status: z.enum(["active", "inactive", "maintenance", "retired"]).optional().describe("Defaults to active."),
      location_id: id("Location").optional(),
      parent_id: id("Parent asset").optional(),
    }).strict()).min(1).max(50),
  },
  annotations: ADD,
  handler: async ({ assets }, ctx) => {
    const caller = await getCaller(ctx);
    await requireVisible(caller.sb, "locations", assets.map((row) => row.location_id));
    await requireVisible(caller.sb, "assets", assets.map((row) => row.parent_id));
    return createMissing(caller, "assets", assets, ["name", "serial_number", "location_id"]);
  },
});
